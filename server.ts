import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import { and, eq, sql } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';

import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { db } from './src/db/index.ts';
import {
  guilds,
  securityConfigs,
  securityIncidents,
  moderationCases,
  auditLogs,
  musicStates,
  guildModules,
  customBranding,
  subscriptions,
  billingHistory,
  whitelistBots,
  tickets,
  giveaways,
  guildRolePowers,
  tempVcConfigs,
  guildAutomationRules,
  guildDirectoryMembers,
  guildServerRoles,
} from './src/db/schema.ts';
import {
  upsertUser,
  ensureStarterGuildsForUser,
  createGuildWithDefaults,
  listGuildsForUser,
  verifyGuildAccess,
  getGuildSnapshot,
} from './src/db/queries.ts';
import {
  PLANS,
  hasEntitlement,
  type PlanTier,
  MODULE_CATALOG,
  DEFAULT_AUDIT_CHANNELS,
  DEFAULT_ROLE_POWER_PRESETS,
  DEFAULT_TEMP_VC_BUTTONS,
} from './packages/shared/src/plans.ts';
import {
  calculateSecurityScore,
  evaluateThreatSignals,
  fingerprintLicenseKey,
  verifyPaymentWebhookSignature,
  scanMessageForPhishing,
} from './packages/security/src/engine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env['NODE_ENV'] === 'production';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Basic security headers (no X-Frame-Options to preserve AI Studio iframe preview)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// Capture raw body for payment webhook HMAC verification
app.use(
  express.json({
    limit: '1mb',
    verify: (req: Request & { rawBody?: string }, _res, buf) => {
      if (req.url === '/api/webhooks/payment') {
        req.rawBody = buf.toString('utf8');
      }
    },
  }),
);

// Sliding window per-IP rate limiter for API routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  bucket.count += 1;
  if (bucket.count > 240) {
    res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    return;
  }
  next();
});

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getGuildIdParam(req: Request): string | null {
  const raw = req.params['guildId'];
  if (!raw || !/^[a-zA-Z0-9_-]{3,64}$/.test(raw)) {
    return null;
  }
  return raw;
}

// Create HTTP server + WebSocket server for real-time updates
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

interface ClientSocket extends WebSocket {
  guildId?: string;
}

wss.on('connection', (socket: ClientSocket) => {
  socket.on('message', (data) => {
    try {
      const parsed = JSON.parse(String(data)) as { type?: string; guildId?: string };
      if (parsed.type === 'subscribe' && typeof parsed.guildId === 'string') {
        socket.guildId = parsed.guildId;
        socket.send(JSON.stringify({ type: 'subscribed', guildId: parsed.guildId }));
      }
    } catch {
      // Ignore malformed payloads
    }
  });
});

function broadcastGuildEvent(guildId: string, event: string, payload: unknown) {
  const message = JSON.stringify({ event, guildId, payload, timestamp: new Date().toISOString() });
  for (const client of wss.clients) {
    const typed = client as ClientSocket;
    if (typed.readyState === WebSocket.OPEN && typed.guildId === guildId) {
      typed.send(message);
    }
  }
}

async function recalcAndSaveScore(guildId: string) {
  const [cfg] = await db
    .select()
    .from(securityConfigs)
    .where(eq(securityConfigs.guildId, guildId))
    .limit(1);
  const [guild] = await db
    .select()
    .from(guilds)
    .where(eq(guilds.guildId, guildId))
    .limit(1);
  if (!cfg || !guild) return null;

  const openIncidents = await db
    .select({ id: securityIncidents.id })
    .from(securityIncidents)
    .where(
      and(
        eq(securityIncidents.guildId, guildId),
        eq(securityIncidents.severity, 'critical'),
        eq(securityIncidents.status, 'contained'),
      ),
    );

  const nextScore = calculateSecurityScore(cfg, openIncidents.length, guild.lockdownActive);
  await db
    .update(guilds)
    .set({ securityScore: nextScore, updatedAt: new Date() })
    .where(eq(guilds.guildId, guildId));
  return nextScore;
}

// Public endpoints
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'aonix-core-api', timestamp: new Date().toISOString() });
});

app.get('/api/plans', (_req: Request, res: Response) => {
  res.json({ plans: Object.values(PLANS) });
});

app.get('/api/status', (_req: Request, res: Response) => {
  res.json({
    service: 'AONIX CORE',
    overall: 'operational',
    components: [
      { name: 'Security Engine', status: 'operational', detail: 'Multi-signal sliding-window evaluator ready' },
      { name: 'Dashboard API', status: 'operational', detail: 'Express REST API serving multi-tenant routes' },
      { name: 'Live Event Stream', status: 'operational', detail: 'WebSocket gateway mounted on /ws' },
      { name: 'PostgreSQL Storage', status: 'operational', detail: 'Cloud SQL Drizzle ORM layer configured' },
      { name: 'Asset Icon Library', status: 'operational', detail: 'Original SVG icon definitions served locally' },
    ],
  });
});

// Phishing scanner dry-run utility (public interactive tester)
app.post('/api/public/scan-sample', (req: Request, res: Response) => {
  const parsed = z.object({ message: z.string().min(1).max(600) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a message sample between 1 and 600 characters.' });
    return;
  }
  const result = scanMessageForPhishing(parsed.data.message);
  res.json(result);
});

// Payment webhook with strict HMAC verification (no hardcoded secrets)
app.post('/api/webhooks/payment', async (req: Request & { rawBody?: string }, res: Response) => {
  const sig = req.header('x-aonix-signature');
  const check = verifyPaymentWebhookSignature(req.rawBody ?? '', sig);
  if (!check.configured) {
    res.status(503).json({
      error: 'Payment webhook secret is not configured in the server environment.',
    });
    return;
  }
  if (!check.valid) {
    res.status(401).json({ error: 'Invalid webhook signature.' });
    return;
  }
  res.json({ received: true });
});

// Auth sync & starter multi-tenant guild creation
app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const name = req.user!.name;
    const user = await upsertUser(uid, email, name);
    await ensureStarterGuildsForUser(uid, email);
    const userGuilds = await listGuildsForUser(uid);
    res.json({ user, guilds: userGuilds });
  } catch (error) {
    console.error('Auth sync failed:', error);
    res.status(500).json({ error: 'Unable to initialize your workspace.' });
  }
});

app.get('/api/guilds', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userGuilds = await listGuildsForUser(req.user!.uid);
    res.json({ guilds: userGuilds });
  } catch (error) {
    console.error('List guilds failed:', error);
    res.status(500).json({ error: 'Unable to load servers.' });
  }
});

const createGuildSchema = z.object({
  name: z.string().min(2).max(60),
  description: z.string().max(180).optional(),
  discordGuildId: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{3,40}$/)
    .optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});

app.post('/api/guilds', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = createGuildSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid server name and configuration.' });
    return;
  }
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const guildId =
      parsed.data.discordGuildId ||
      `guild-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    await createGuildWithDefaults({
      guildId,
      ownerUid: uid,
      ownerEmail: email,
      name: parsed.data.name,
      description: parsed.data.description ?? '',
      accentColor: parsed.data.accentColor ?? '#2563EB',
      plan: 'FREE',
      seedRichData: false,
    });
    const snapshot = await getGuildSnapshot(guildId);
    res.status(201).json({ snapshot });
  } catch (error) {
    console.error('Create guild failed:', error);
    res.status(500).json({ error: 'Could not register server.' });
  }
});

// Middleware verifying caller belongs to requested guildId
async function requireGuildMember(req: AuthRequest, res: Response, next: NextFunction) {
  const guildId = getGuildIdParam(req);
  if (!guildId) {
    res.status(400).json({ error: 'Invalid server identifier.' });
    return;
  }
  const role = await verifyGuildAccess(guildId, req.user!.uid);
  if (!role) {
    res.status(403).json({ error: 'Access denied for this Discord server.' });
    return;
  }
  res.locals['guildId'] = guildId;
  res.locals['guildRole'] = role;
  next();
}

app.get(
  '/api/guilds/:guildId/snapshot',
  requireAuth,
  requireGuildMember,
  async (_req: AuthRequest, res: Response) => {
    try {
      const guildId = res.locals['guildId'] as string;
      const snapshot = await getGuildSnapshot(guildId);
      if (!snapshot) {
        res.status(404).json({ error: 'Server not found.' });
        return;
      }
      res.json(snapshot);
    } catch (error) {
      console.error('Snapshot fetch failed:', error);
      res.status(500).json({ error: 'Unable to load server configuration.' });
    }
  },
);

const securityPatchSchema = z.object({
  antiNukeEnabled: z.boolean().optional(),
  channelDeleteLimit: z.number().int().min(1).max(50).optional(),
  channelCreateLimit: z.number().int().min(1).max(50).optional(),
  roleDeleteLimit: z.number().int().min(1).max(50).optional(),
  roleModifyLimit: z.number().int().min(1).max(50).optional(),
  massBanLimit: z.number().int().min(1).max(50).optional(),
  massKickLimit: z.number().int().min(1).max(50).optional(),
  webhookAbuseLimit: z.number().int().min(1).max(50).optional(),
  dangerousPermGuard: z.boolean().optional(),
  containmentAction: z.enum(['quarantine', 'strip-roles', 'kick', 'alert-only']).optional(),
  antiNukeWindowSec: z.number().int().min(10).max(600).optional(),
  requireMultiSignal: z.boolean().optional(),
  autoRollbackSafe: z.boolean().optional(),
  antiRaidEnabled: z.boolean().optional(),
  joinVelocityLimit: z.number().int().min(3).max(200).optional(),
  joinWindowSec: z.number().int().min(5).max(300).optional(),
  minAccountAgeDays: z.number().int().min(0).max(365).optional(),
  autoLockdownEnabled: z.boolean().optional(),
  autoVerificationMode: z.enum(['low', 'medium', 'high', 'highest']).optional(),
  raidRestrictionMinutes: z.number().int().min(5).max(720).optional(),
  antiBotEnabled: z.boolean().optional(),
  requireBotVerification: z.boolean().optional(),
  unauthorizedBotAction: z.enum(['quarantine', 'kick', 'alert-only']).optional(),
  antiPhishingEnabled: z.boolean().optional(),
  blockMaliciousLinks: z.boolean().optional(),
  blockSuspiciousAttachments: z.boolean().optional(),
  scamHeuristicLevel: z.enum(['standard', 'strict', 'paranoid']).optional(),
  blockedDomains: z.array(z.string().max(120)).max(50).optional(),
  allowedDomains: z.array(z.string().max(120)).max(50).optional(),
  antiSpamEnabled: z.boolean().optional(),
  messageRateLimit: z.number().int().min(2).max(40).optional(),
  mentionSpamLimit: z.number().int().min(2).max(30).optional(),
  emojiSpamLimit: z.number().int().min(3).max(60).optional(),
  duplicateWindowSec: z.number().int().min(5).max(180).optional(),
  floodProtection: z.boolean().optional(),
  spamPunishment: z.enum(['warn', 'mute', 'timeout', 'kick']).optional(),
  vanityGuardEnabled: z.boolean().optional(),
  webhookKillSwitch: z.boolean().optional(),
  roleHierarchyGuard: z.boolean().optional(),
  auditAutoSync: z.boolean().optional(),
  nightmodeEnabled: z.boolean().optional(),
  nightmodeStartHour: z.number().int().min(0).max(23).optional(),
  nightmodeEndHour: z.number().int().min(0).max(23).optional(),
  nightmodeRestrictPerms: z.boolean().optional(),
});

app.patch(
  '/api/guilds/:guildId/security',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = securityPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid security configuration values.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [guild] = await db
        .select()
        .from(guilds)
        .where(eq(guilds.guildId, guildId))
        .limit(1);
      if (!guild) {
        res.status(404).json({ error: 'Server not found.' });
        return;
      }

      const plan = (guild.plan as PlanTier) || 'FREE';
      if (parsed.data.antiNukeEnabled === true && !hasEntitlement(plan, 'advancedAntiNuke')) {
        res.status(403).json({
          error: 'Advanced Anti-Nuke requires a Premium or Ultimate plan for this server.',
        });
        return;
      }
      if (parsed.data.antiRaidEnabled === true && !hasEntitlement(plan, 'advancedAntiRaid')) {
        res.status(403).json({
          error: 'Advanced Anti-Raid requires a Premium or Ultimate plan for this server.',
        });
        return;
      }

      const [updated] = await db
        .update(securityConfigs)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(securityConfigs.guildId, guildId))
        .returning();

      const securityScore = await recalcAndSaveScore(guildId);

      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: 'Security Policy Saved',
        details: `Updated ${Object.keys(parsed.data).join(', ')}`,
        severity: 'info',
      });

      broadcastGuildEvent(guildId, 'security.updated', { securityConfig: updated, securityScore });
      res.json({ securityConfig: updated, securityScore });
    } catch (error) {
      console.error('Security config update failed:', error);
      res.status(500).json({ error: 'Could not save security configuration.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/lockdown',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z.object({ active: z.boolean() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Missing lockdown toggle value.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(guilds)
        .set({
          lockdownActive: parsed.data.active,
          verificationLevel: parsed.data.active ? 'highest' : 'high',
          updatedAt: new Date(),
        })
        .where(eq(guilds.guildId, guildId))
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: parsed.data.active ? 'Emergency Lockdown Enabled' : 'Emergency Lockdown Lifted',
        details: parsed.data.active
          ? 'New joins restricted and elevated verification activated across all channels.'
          : 'Normal server access restored.',
        severity: parsed.data.active ? 'critical' : 'info',
      });

      const securityScore = await recalcAndSaveScore(guildId);
      broadcastGuildEvent(guildId, 'lockdown.changed', {
        lockdownActive: parsed.data.active,
        securityScore,
      });
      res.json({ guild: { ...updated, securityScore } });
    } catch (error) {
      console.error('Lockdown toggle failed:', error);
      res.status(500).json({ error: 'Unable to update lockdown state.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/simulate-threat',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        type: z.enum(['anti_nuke', 'anti_raid', 'anti_bot', 'anti_phishing', 'anti_spam']),
        singleSignalOnly: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid incident test payload.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [cfg] = await db
        .select()
        .from(securityConfigs)
        .where(eq(securityConfigs.guildId, guildId))
        .limit(1);
      if (!cfg) {
        res.status(404).json({ error: 'Security configuration not found.' });
        return;
      }

      const signalsByType = {
        anti_nuke: parsed.data.singleSignalOnly
          ? ['1 channel deleted by elevated member']
          : ['3 channels deleted inside 18s', '2 webhooks created rapidly', 'role overwrite edited'],
        anti_raid: parsed.data.singleSignalOnly
          ? ['4 joins in 10s']
          : ['19 joins in 12s', '14 accounts newer than 48h', 'identical default avatars'],
        anti_bot: parsed.data.singleSignalOnly
          ? ['bot added by trusted owner']
          : ['unlisted bot ID not in whitelist', 'requested elevated guild permissions'],
        anti_phishing: parsed.data.singleSignalOnly
          ? ['unrecognized shortener link']
          : ['matched known phishing lure pattern', 'posted across 4 channels in 9s'],
        anti_spam: parsed.data.singleSignalOnly
          ? ['4 fast messages']
          : ['11 duplicate messages in 10s', '9 role mentions in single burst'],
      };

      const evaluation = evaluateThreatSignals(
        {
          type: parsed.data.type,
          actorTag: `sim_actor_${Math.floor(1000 + Math.random() * 9000)}`,
          signals: signalsByType[parsed.data.type],
          targetSummary: parsed.data.type === 'anti_nuke' ? 'text channels & roles' : 'guild chat channels',
        },
        {
          requireMultiSignal: cfg.requireMultiSignal,
          autoRollbackSafe: cfg.autoRollbackSafe,
          containmentAction: cfg.containmentAction,
        },
      );

      const code = `INC-${Math.floor(4100 + Math.random() * 5800)}`;
      const [incident] = await db
        .insert(securityIncidents)
        .values({
          guildId,
          incidentCode: code,
          type: parsed.data.type,
          severity: evaluation.severity,
          status: evaluation.status,
          title: evaluation.title,
          summary: evaluation.summary,
          actorTag: String(evaluation.evidence['actor']),
          signalCount: signalsByType[parsed.data.type].length,
          evidenceJson: evaluation.evidence,
          rollbackAvailable: evaluation.rollbackAvailable,
        })
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: 'AONIX Engine',
        action: evaluation.shouldContain ? `Incident Contained (${code})` : `Incident Observed (${code})`,
        details: evaluation.summary,
        severity: evaluation.shouldContain ? 'warning' : 'info',
      });

      const securityScore = await recalcAndSaveScore(guildId);
      broadcastGuildEvent(guildId, 'incident.created', { incident, securityScore });
      res.status(201).json({ incident, evaluation, securityScore });
    } catch (error) {
      console.error('Threat evaluation failed:', error);
      res.status(500).json({ error: 'Unable to run threat signal check.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/incidents/:incidentId/resolve',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const incidentId = Number(req.params['incidentId']);
    if (!Number.isInteger(incidentId) || incidentId <= 0) {
      res.status(400).json({ error: 'Invalid incident ID.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(securityIncidents)
        .set({
          status: 'resolved',
          rollbackAvailable: false,
          resolvedBy: req.user!.email ?? 'Operator',
        })
        .where(and(eq(securityIncidents.id, incidentId), eq(securityIncidents.guildId, guildId)))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Incident not found in this server.' });
        return;
      }

      const securityScore = await recalcAndSaveScore(guildId);
      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: `Incident Resolved (${updated.incidentCode})`,
        details: req.body?.rollback ? 'Marked resolved with safe metadata rollback queued.' : 'Incident closed after review.',
        severity: 'info',
      });

      broadcastGuildEvent(guildId, 'incident.resolved', { incident: updated, securityScore });
      res.json({ incident: updated, securityScore });
    } catch (error) {
      console.error('Resolve incident failed:', error);
      res.status(500).json({ error: 'Could not resolve incident.' });
    }
  },
);

const createCaseSchema = z.object({
  action: z.enum(['warn', 'mute', 'timeout', 'kick', 'ban', 'quarantine', 'purge', 'slowmode']),
  targetUser: z.string().min(2).max(60),
  targetId: z.string().min(3).max(32),
  reason: z.string().min(3).max(240),
  evidence: z.string().max(400).optional(),
  duration: z.string().max(40).optional(),
});

app.post(
  '/api/guilds/:guildId/moderation/cases',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = createCaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required moderation case fields.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [{ maxCase }] = await db
        .select({ maxCase: sql<number>`coalesce(max(${moderationCases.caseNumber}), 1000)` })
        .from(moderationCases)
        .where(eq(moderationCases.guildId, guildId));

      const nextCaseNumber = Number(maxCase) + 1;
      const [created] = await db
        .insert(moderationCases)
        .values({
          guildId,
          caseNumber: nextCaseNumber,
          action: parsed.data.action,
          targetUser: parsed.data.targetUser,
          targetId: parsed.data.targetId,
          moderator: req.user!.email ?? 'Operator',
          reason: parsed.data.reason,
          evidence: parsed.data.evidence ?? '',
          duration: parsed.data.duration ?? 'Record',
          appealStatus: 'none',
        })
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'moderation',
        actor: req.user!.email ?? 'Operator',
        action: `Case #${nextCaseNumber} (${parsed.data.action})`,
        details: `${parsed.data.targetUser}: ${parsed.data.reason}`,
        severity: parsed.data.action === 'ban' || parsed.data.action === 'quarantine' ? 'warning' : 'info',
      });

      broadcastGuildEvent(guildId, 'moderation.created', { case: created });
      res.status(201).json({ case: created });
    } catch (error) {
      console.error('Create moderation case failed:', error);
      res.status(500).json({ error: 'Unable to create moderation case.' });
    }
  },
);

app.patch(
  '/api/guilds/:guildId/moderation/cases/:caseId',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const caseId = Number(req.params['caseId']);
    const parsed = z
      .object({ appealStatus: z.enum(['none', 'open', 'approved', 'rejected']) })
      .safeParse(req.body);
    if (!Number.isInteger(caseId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid appeal status update.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(moderationCases)
        .set({ appealStatus: parsed.data.appealStatus })
        .where(and(eq(moderationCases.id, caseId), eq(moderationCases.guildId, guildId)))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }
      res.json({ case: updated });
    } catch (error) {
      console.error('Appeal update failed:', error);
      res.status(500).json({ error: 'Could not update appeal status.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/bots',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        botId: z.string().regex(/^\d{10,22}$/),
        botName: z.string().min(2).max(60),
        permissionsSummary: z.string().min(2).max(160).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid Discord bot ID (10-22 digits) and name.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [bot] = await db
        .insert(whitelistBots)
        .values({
          guildId,
          botId: parsed.data.botId,
          botName: parsed.data.botName,
          verifiedBy: req.user!.email ?? 'Operator',
          permissionsSummary: parsed.data.permissionsSummary ?? 'Read Messages, Send Embeds',
        })
        .onConflictDoNothing()
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: 'Bot Whitelisted',
        details: `${parsed.data.botName} (${parsed.data.botId}) approved for this server.`,
        severity: 'info',
      });

      res.status(201).json({ bot });
    } catch (error) {
      console.error('Add whitelist bot failed:', error);
      res.status(500).json({ error: 'Unable to whitelist bot.' });
    }
  },
);

app.delete(
  '/api/guilds/:guildId/bots/:id',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid bot entry ID.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      await db
        .delete(whitelistBots)
        .where(and(eq(whitelistBots.id, id), eq(whitelistBots.guildId, guildId)));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete whitelist bot failed:', error);
      res.status(500).json({ error: 'Could not remove bot from whitelist.' });
    }
  },
);

app.patch(
  '/api/guilds/:guildId/music',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        action: z
          .enum(['toggle-pause', 'skip', 'stop', 'shuffle', 'loop', 'volume', 'autoplay', 'enqueue'])
          .optional(),
        volume: z.number().int().min(0).max(100).optional(),
        loopMode: z.enum(['off', 'track', 'queue']).optional(),
        trackTitle: z.string().min(1).max(80).optional(),
        trackArtist: z.string().min(1).max(60).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid music control payload.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [current] = await db
        .select()
        .from(musicStates)
        .where(eq(musicStates.guildId, guildId))
        .limit(1);
      if (!current) {
        res.status(404).json({ error: 'Music state not initialized.' });
        return;
      }

      let nextTrack = current.currentTrack;
      let nextQueue = [...(current.queueJson ?? [])];
      let nextPaused = current.paused;
      let nextVolume = parsed.data.volume ?? current.volume;
      let nextLoop = parsed.data.loopMode ?? current.loopMode;
      let nextShuffle = current.shuffle;
      let nextAutoplay = current.autoplay;

      switch (parsed.data.action) {
        case 'toggle-pause':
          nextPaused = !nextPaused;
          break;
        case 'skip':
          if (nextQueue.length > 0) {
            const popped = nextQueue.shift()!;
            nextTrack = { ...popped, elapsedSec: 0 };
            nextPaused = false;
          } else {
            nextTrack = null;
          }
          break;
        case 'stop':
          nextPaused = true;
          nextTrack = nextTrack ? { ...nextTrack, elapsedSec: 0 } : null;
          break;
        case 'shuffle':
          nextShuffle = !nextShuffle;
          if (nextShuffle && nextQueue.length > 1) {
            nextQueue = [...nextQueue].reverse();
          }
          break;
        case 'loop':
          nextLoop = nextLoop === 'off' ? 'track' : nextLoop === 'track' ? 'queue' : 'off';
          break;
        case 'autoplay':
          nextAutoplay = !nextAutoplay;
          break;
        case 'enqueue':
          if (parsed.data.trackTitle) {
            const item = {
              id: `trk-${Date.now().toString(36)}`,
              title: parsed.data.trackTitle,
              artist: parsed.data.trackArtist || 'Authorized Source',
              durationSec: 215,
              source: 'Authorized Stream',
              requestedBy: req.user!.email ?? 'Operator',
            };
            if (!nextTrack) {
              nextTrack = { ...item, elapsedSec: 0 };
            } else {
              nextQueue.push(item);
            }
          }
          break;
        default:
          break;
      }

      const [updated] = await db
        .update(musicStates)
        .set({
          currentTrack: nextTrack,
          queueJson: nextQueue,
          paused: nextPaused,
          volume: nextVolume,
          loopMode: nextLoop,
          shuffle: nextShuffle,
          autoplay: nextAutoplay,
          updatedAt: new Date(),
        })
        .where(eq(musicStates.guildId, guildId))
        .returning();

      broadcastGuildEvent(guildId, 'music.updated', { music: updated });
      res.json({ music: updated });
    } catch (error) {
      console.error('Music update failed:', error);
      res.status(500).json({ error: 'Unable to update audio queue.' });
    }
  },
);

app.patch(
  '/api/guilds/:guildId/modules/:moduleKey',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const moduleKey = req.params['moduleKey'] ?? '';
    const validKey = MODULE_CATALOG.some((m) => m.key === moduleKey);
    if (!validKey) {
      res.status(400).json({ error: 'Unknown module identifier.' });
      return;
    }
    const parsed = z
      .object({
        enabled: z.boolean().optional(),
        configJson: z.record(z.string(), z.unknown()).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid module configuration.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [existing] = await db
        .select()
        .from(guildModules)
        .where(and(eq(guildModules.guildId, guildId), eq(guildModules.moduleKey, moduleKey)))
        .limit(1);

      const nextEnabled = parsed.data.enabled ?? existing?.enabled ?? false;
      const nextConfig = parsed.data.configJson ?? existing?.configJson ?? {};

      const [updated] = await db
        .insert(guildModules)
        .values({
          guildId,
          moduleKey,
          enabled: nextEnabled,
          configJson: nextConfig,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [guildModules.guildId, guildModules.moduleKey],
          set: { enabled: nextEnabled, configJson: nextConfig, updatedAt: new Date() },
        })
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'modules',
        actor: req.user!.email ?? 'Operator',
        action: `${moduleKey} ${nextEnabled ? 'Enabled' : 'Disabled'}`,
        details: 'Per-server module preference saved.',
        severity: 'info',
      });

      res.json({ module: updated });
    } catch (error) {
      console.error('Module update failed:', error);
      res.status(500).json({ error: 'Could not update module.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/tickets',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        category: z.string().min(2).max(40),
        subject: z.string().min(3).max(140),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid ticket category and subject.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [{ maxNo }] = await db
        .select({ maxNo: sql<number>`coalesce(max(${tickets.ticketNumber}), 200)` })
        .from(tickets)
        .where(eq(tickets.guildId, guildId));

      const [created] = await db
        .insert(tickets)
        .values({
          guildId,
          ticketNumber: Number(maxNo) + 1,
          author: req.user!.email ?? 'Operator',
          category: parsed.data.category,
          subject: parsed.data.subject,
          status: 'open',
        })
        .returning();

      res.status(201).json({ ticket: created });
    } catch (error) {
      console.error('Create ticket failed:', error);
      res.status(500).json({ error: 'Could not create ticket.' });
    }
  },
);

app.patch(
  '/api/guilds/:guildId/tickets/:ticketId',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const ticketId = Number(req.params['ticketId']);
    const parsed = z
      .object({ status: z.enum(['open', 'in_progress', 'closed']) })
      .safeParse(req.body);
    if (!Number.isInteger(ticketId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid ticket update.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(tickets)
        .set({ status: parsed.data.status })
        .where(and(eq(tickets.id, ticketId), eq(tickets.guildId, guildId)))
        .returning();
      res.json({ ticket: updated });
    } catch (error) {
      console.error('Update ticket failed:', error);
      res.status(500).json({ error: 'Could not update ticket status.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/giveaways',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        title: z.string().min(3).max(90),
        prize: z.string().min(2).max(90),
        winnersCount: z.number().int().min(1).max(20),
        durationDays: z.number().int().min(1).max(60),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid giveaway details.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [created] = await db
        .insert(giveaways)
        .values({
          guildId,
          title: parsed.data.title,
          prize: parsed.data.prize,
          winnersCount: parsed.data.winnersCount,
          participantsCount: 0,
          status: 'active',
          endsAt: new Date(Date.now() + parsed.data.durationDays * 86400_000),
        })
        .returning();
      res.status(201).json({ giveaway: created });
    } catch (error) {
      console.error('Create giveaway failed:', error);
      res.status(500).json({ error: 'Could not create giveaway.' });
    }
  },
);

const buttonConfigSchema = z.object({
  label: z.string().min(1).max(36),
  icon: z.string().min(1).max(32),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  style: z.enum(['solid', 'outline', 'glass']),
});

const auditChannelSchema = z.object({
  key: z.string().min(1).max(32),
  label: z.string().min(2).max(60),
  channelName: z.string().min(2).max(50),
  enabled: z.boolean(),
  retentionDays: z.number().int().min(7).max(365),
});

const brandingSchema = z.object({
  embedTitlePrefix: z.string().min(2).max(50).optional(),
  embedFooter: z.string().min(2).max(90).optional(),
  embedColorHex: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  dashboardTheme: z.enum(['obsidian', 'midnight', 'steel']).optional(),
  iconStyle: z.enum(['geometric', 'outlined', 'solid']).optional(),
  fallbackMode: z.enum(['label-prefix', 'plain-header', 'asset-embed']).optional(),
  serverLogoUrl: z.string().max(400).optional(),
  bannerUrl: z.string().max(400).optional(),
  buttonConfigs: z.record(z.string(), buttonConfigSchema).optional(),
  auditChannels: z.array(auditChannelSchema).max(12).optional(),
});

app.patch(
  '/api/guilds/:guildId/branding',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = brandingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid branding values.' });
      return;
    }
    if (
      (parsed.data.serverLogoUrl && !isSafeUrl(parsed.data.serverLogoUrl)) ||
      (parsed.data.bannerUrl && !isSafeUrl(parsed.data.bannerUrl))
    ) {
      res.status(400).json({ error: 'Branding URLs must use https:// or local asset paths.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(customBranding)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(customBranding.guildId, guildId))
        .returning();

      if (parsed.data.embedColorHex || parsed.data.bannerUrl || parsed.data.dashboardTheme) {
        await db
          .update(guilds)
          .set({
            ...(parsed.data.embedColorHex ? { accentColor: parsed.data.embedColorHex } : {}),
            ...(parsed.data.bannerUrl ? { bannerUrl: parsed.data.bannerUrl } : {}),
            ...(parsed.data.dashboardTheme ? { iconTheme: parsed.data.dashboardTheme } : {}),
            updatedAt: new Date(),
          })
          .where(eq(guilds.guildId, guildId));
      }

      await db.insert(auditLogs).values({
        guildId,
        category: 'branding',
        actor: req.user!.email ?? 'Operator',
        action: 'Server Branding Saved',
        details: 'Isolated embed color, banner, and icon fallback preferences updated.',
        severity: 'info',
      });

      broadcastGuildEvent(guildId, 'branding.updated', { branding: updated });
      res.json({ branding: updated });
    } catch (error) {
      console.error('Branding update failed:', error);
      res.status(500).json({ error: 'Could not save branding preferences.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/subscription',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        plan: z.enum(['FREE', 'PRO', 'PREMIUM', 'ULTIMATE']).optional(),
        billingCycle: z.enum(['monthly', 'annual']).optional(),
        cancelAtPeriodEnd: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid subscription request.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [existing] = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.guildId, guildId))
        .limit(1);

      const nextPlan: PlanTier = parsed.data.plan ?? (existing?.plan as PlanTier) ?? 'FREE';
      const cycle = parsed.data.billingCycle ?? (existing?.billingCycle as 'monthly' | 'annual') ?? 'monthly';
      const def = PLANS[nextPlan];
      const amountCents = cycle === 'annual' ? def.annualPriceCents : def.monthlyPriceCents;
      const cancelAtEnd = parsed.data.cancelAtPeriodEnd ?? false;

      const [updatedSub] = await db
        .update(subscriptions)
        .set({
          plan: nextPlan,
          billingCycle: cycle,
          amountCents,
          cancelAtPeriodEnd: cancelAtEnd,
          status: cancelAtEnd ? 'canceling' : 'active',
          licenseKeyFingerprint: fingerprintLicenseKey(guildId, nextPlan),
          currentPeriodEnd: new Date(Date.now() + (cycle === 'annual' ? 365 : 30) * 86400_000),
          updatedAt: new Date(),
        })
        .where(eq(subscriptions.guildId, guildId))
        .returning();

      await db
        .update(guilds)
        .set({
          plan: nextPlan,
          planStatus: cancelAtEnd ? 'canceling' : 'active',
          updatedAt: new Date(),
        })
        .where(eq(guilds.guildId, guildId));

      if (parsed.data.plan && parsed.data.plan !== existing?.plan && amountCents > 0) {
        await db.insert(billingHistory).values({
          guildId,
          invoiceNumber: `INV-${guildId.slice(-4).toUpperCase()}-${Date.now().toString().slice(-4)}`,
          plan: nextPlan,
          amountCents,
          status: 'paid',
        });
      }

      await db.insert(auditLogs).values({
        guildId,
        category: 'billing',
        actor: req.user!.email ?? 'Operator',
        action: cancelAtEnd ? 'Cancellation Scheduled' : `Plan Updated to ${nextPlan}`,
        details: `Cycle: ${cycle} · Entitlements refreshed for this guild only.`,
        severity: 'info',
      });

      const invoices = await db
        .select()
        .from(billingHistory)
        .where(eq(billingHistory.guildId, guildId));

      res.json({ subscription: updatedSub, billingHistory: invoices });
    } catch (error) {
      console.error('Subscription update failed:', error);
      res.status(500).json({ error: 'Unable to update subscription.' });
    }
  },
);

// 1-Click Full Server Hardening Setup (Anti-Nuke, Audit Suite, Role Powers, Temp VC)
app.post(
  '/api/guilds/:guildId/one-click-setup',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        profile: z.enum(['zero-nuke', 'balanced', 'creator-hub']).default('zero-nuke'),
      })
      .safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid setup profile.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const profile = parsed.data.profile;
      const hardened = profile === 'zero-nuke';

      const [guild] = await db
        .select()
        .from(guilds)
        .where(eq(guilds.guildId, guildId))
        .limit(1);
      if (!guild) {
        res.status(404).json({ error: 'Server not found.' });
        return;
      }

      const plan = (guild.plan as PlanTier) || 'FREE';
      const allowAdvanced = hasEntitlement(plan, 'advancedAntiNuke');

      await db
        .update(securityConfigs)
        .set({
          antiNukeEnabled: allowAdvanced ? true : undefined,
          antiRaidEnabled: allowAdvanced ? true : undefined,
          channelDeleteLimit: hardened ? 2 : 3,
          channelCreateLimit: hardened ? 3 : 5,
          roleDeleteLimit: hardened ? 1 : 2,
          roleModifyLimit: hardened ? 2 : 4,
          massBanLimit: hardened ? 2 : 4,
          massKickLimit: hardened ? 2 : 5,
          webhookAbuseLimit: hardened ? 1 : 3,
          dangerousPermGuard: true,
          containmentAction: hardened ? 'quarantine' : 'strip-roles',
          requireMultiSignal: true,
          autoRollbackSafe: true,
          vanityGuardEnabled: true,
          webhookKillSwitch: true,
          roleHierarchyGuard: true,
          auditAutoSync: true,
          joinVelocityLimit: hardened ? 8 : 12,
          minAccountAgeDays: hardened ? 14 : 7,
          autoLockdownEnabled: true,
          autoVerificationMode: hardened ? 'highest' : 'high',
          antiBotEnabled: true,
          requireBotVerification: true,
          antiPhishingEnabled: true,
          blockMaliciousLinks: true,
          blockSuspiciousAttachments: true,
          scamHeuristicLevel: hardened ? 'paranoid' : 'strict',
          antiSpamEnabled: true,
          floodProtection: true,
          spamPunishment: 'timeout',
          updatedAt: new Date(),
        })
        .where(eq(securityConfigs.guildId, guildId));

      await db
        .update(customBranding)
        .set({
          auditChannels: DEFAULT_AUDIT_CHANNELS,
          updatedAt: new Date(),
        })
        .where(eq(customBranding.guildId, guildId));

      // Enable core security + logging + Temp VC modules in 1 click
      for (const key of ['autoMod', 'logging', 'welcome', 'autoRole', 'backups', 'tickets', 'tempVoice']) {
        await db
          .insert(guildModules)
          .values({
            guildId,
            moduleKey: key,
            enabled: true,
            configJson: { channel: '#aonix-nuke-logs', strictness: hardened ? 'maximum' : 'balanced' },
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [guildModules.guildId, guildModules.moduleKey],
            set: { enabled: true, updatedAt: new Date() },
          });
      }

      // Ensure Temp VC hub is enabled
      await db
        .insert(tempVcConfigs)
        .values({
          guildId,
          enabled: true,
          categoryName: profile === 'creator-hub' ? 'Creator Voice Suites' : 'AONIX Voice Hubs',
          hubChannelName: 'Join to Create',
          namingTemplate: "{user}'s Room",
          defaultUserLimit: profile === 'creator-hub' ? 12 : 6,
          bitrateKbps: profile === 'creator-hub' ? 192 : 96,
          defaultPrivacy: 'open',
          autoDeleteDelaySec: 15,
          controlButtonsJson: DEFAULT_TEMP_VC_BUTTONS,
          activeRoomsJson: [],
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: tempVcConfigs.guildId,
          set: {
            enabled: true,
            categoryName: profile === 'creator-hub' ? 'Creator Voice Suites' : 'AONIX Voice Hubs',
            bitrateKbps: profile === 'creator-hub' ? 192 : 96,
            updatedAt: new Date(),
          },
        });

      const score = await recalcAndSaveScore(guildId);

      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: `1-Click Setup Completed (${profile})`,
        details: allowAdvanced
          ? 'Applied Zero-Nuke guards, 6 audit channels, role matrix, and Temp VC hub.'
          : 'Applied core protections, 6 audit channels, and Temp VC hub. Upgrade to Premium to unlock advanced Anti-Nuke/Anti-Raid.',
        severity: 'info',
      });

      broadcastGuildEvent(guildId, 'setup.completed', { profile, securityScore: score });
      res.json({ ok: true, profile, securityScore: score });
    } catch (error) {
      console.error('One-click setup failed:', error);
      res.status(500).json({ error: 'Unable to run one-click setup.' });
    }
  },
);

// 1-Click Audit Log Suite Setup
app.post(
  '/api/guilds/:guildId/audit-setup',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        channels: z.array(auditChannelSchema).max(12).optional(),
      })
      .safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid audit channel definitions.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const nextChannels = parsed.data.channels ?? DEFAULT_AUDIT_CHANNELS;
      await db
        .update(customBranding)
        .set({ auditChannels: nextChannels, updatedAt: new Date() })
        .where(eq(customBranding.guildId, guildId));

      await db
        .update(securityConfigs)
        .set({ auditAutoSync: true, updatedAt: new Date() })
        .where(eq(securityConfigs.guildId, guildId));

      await db
        .insert(guildModules)
        .values({ guildId, moduleKey: 'logging', enabled: true, configJson: { synced: true }, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: [guildModules.guildId, guildModules.moduleKey],
          set: { enabled: true, updatedAt: new Date() },
        });

      await db.insert(auditLogs).values({
        guildId,
        category: 'config',
        actor: req.user!.email ?? 'Operator',
        action: '1-Click Audit Log Suite Synced',
        details: `Configured ${nextChannels.filter((c) => c.enabled).length} isolated audit log channels.`,
        severity: 'info',
      });

      broadcastGuildEvent(guildId, 'audit.synced', { channels: nextChannels });
      res.json({ auditChannels: nextChannels });
    } catch (error) {
      console.error('Audit setup failed:', error);
      res.status(500).json({ error: 'Could not configure audit channels.' });
    }
  },
);

// Per-Role Power Matrix Routes
const rolePowerSchema = z.object({
  roleName: z.string().min(2).max(40),
  roleColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  roleTier: z.enum(['executive', 'security', 'moderation', 'staff', 'member']).optional(),
  priority: z.number().int().min(1).max(100).optional(),
  canManageChannels: z.boolean().optional(),
  canManageRoles: z.boolean().optional(),
  canBanMembers: z.boolean().optional(),
  canKickMembers: z.boolean().optional(),
  canManageWebhooks: z.boolean().optional(),
  canBypassAntiSpam: z.boolean().optional(),
  canBypassAntiLink: z.boolean().optional(),
  canUseTempVcAdmin: z.boolean().optional(),
  canTriggerLockdown: z.boolean().optional(),
  canViewAuditLogs: z.boolean().optional(),
  canManageMusic: z.boolean().optional(),
  canCustomizeBot: z.boolean().optional(),
  maxActionsPerMin: z.number().int().min(1).max(60).optional(),
});

app.post(
  '/api/guilds/:guildId/role-powers',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = rolePowerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid role name and permission values.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [created] = await db
        .insert(guildRolePowers)
        .values({ guildId, ...parsed.data, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: [guildRolePowers.guildId, guildRolePowers.roleName],
          set: { ...parsed.data, updatedAt: new Date() },
        })
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: `Role Power Saved (${parsed.data.roleName})`,
        details: `Rate cap ${parsed.data.maxActionsPerMin ?? 5}/min configured.`,
        severity: 'info',
      });
      res.status(201).json({ rolePower: created });
    } catch (error) {
      console.error('Create role power failed:', error);
      res.status(500).json({ error: 'Could not save role power.' });
    }
  },
);

app.patch(
  '/api/guilds/:guildId/role-powers/:id',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const id = Number(req.params['id']);
    const parsed = rolePowerSchema.partial().safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Invalid role power update.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(guildRolePowers)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(and(eq(guildRolePowers.id, id), eq(guildRolePowers.guildId, guildId)))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Role profile not found.' });
        return;
      }
      broadcastGuildEvent(guildId, 'roles.updated', { rolePower: updated });
      res.json({ rolePower: updated });
    } catch (error) {
      console.error('Update role power failed:', error);
      res.status(500).json({ error: 'Could not update role power.' });
    }
  },
);

app.delete(
  '/api/guilds/:guildId/role-powers/:id',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid role ID.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      await db
        .delete(guildRolePowers)
        .where(and(eq(guildRolePowers.id, id), eq(guildRolePowers.guildId, guildId)));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete role power failed:', error);
      res.status(500).json({ error: 'Could not remove role profile.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/role-powers/preset',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z.object({ preset: z.enum(['zero-trust', 'balanced']) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid preset.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      for (const base of DEFAULT_ROLE_POWER_PRESETS) {
        const adjusted =
          parsed.data.preset === 'zero-trust'
            ? {
                ...base,
                canManageWebhooks: false,
                canManageRoles: base.roleTier === 'executive',
                canBypassAntiLink: false,
                maxActionsPerMin: Math.max(2, Math.floor(base.maxActionsPerMin / 2)),
              }
            : base;
        await db
          .insert(guildRolePowers)
          .values({ guildId, ...adjusted, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: [guildRolePowers.guildId, guildRolePowers.roleName],
            set: { ...adjusted, updatedAt: new Date() },
          });
      }
      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: `Role Preset Applied (${parsed.data.preset})`,
        details: 'Updated action caps and least-privilege powers across staff tiers.',
        severity: 'info',
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Apply role preset failed:', error);
      res.status(500).json({ error: 'Could not apply role preset.' });
    }
  },
);

// Temp VC (Join-to-Create) Routes
const tempVcPatchSchema = z.object({
  enabled: z.boolean().optional(),
  categoryName: z.string().min(2).max(60).optional(),
  hubChannelName: z.string().min(2).max(60).optional(),
  namingTemplate: z.string().min(2).max(60).optional(),
  defaultUserLimit: z.number().int().min(0).max(99).optional(),
  bitrateKbps: z.number().int().min(64).max(384).optional(),
  defaultPrivacy: z.enum(['open', 'locked', 'hidden']).optional(),
  autoDeleteDelaySec: z.number().int().min(0).max(120).optional(),
  controlButtonsJson: z
    .array(
      z.object({
        key: z.string().min(1).max(24),
        label: z.string().min(1).max(28),
        icon: z.string().min(1).max(28),
        enabled: z.boolean(),
      }),
    )
    .max(12)
    .optional(),
});

app.patch(
  '/api/guilds/:guildId/temp-vc',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = tempVcPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid Temp VC settings.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(tempVcConfigs)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(tempVcConfigs.guildId, guildId))
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'modules',
        actor: req.user!.email ?? 'Operator',
        action: 'Temp VC Settings Updated',
        details: `Hub: ${updated?.hubChannelName ?? 'Join to Create'} · Bitrate: ${updated?.bitrateKbps ?? 96}kbps`,
        severity: 'info',
      });

      broadcastGuildEvent(guildId, 'tempvc.updated', { tempVc: updated });
      res.json({ tempVc: updated });
    } catch (error) {
      console.error('Temp VC update failed:', error);
      res.status(500).json({ error: 'Could not save Temp VC settings.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/temp-vc/rooms',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        name: z.string().min(2).max(48).optional(),
        userLimit: z.number().int().min(0).max(99).optional(),
        privacy: z.enum(['open', 'locked', 'hidden']).optional(),
      })
      .safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid room configuration.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [cfg] = await db
        .select()
        .from(tempVcConfigs)
        .where(eq(tempVcConfigs.guildId, guildId))
        .limit(1);
      if (!cfg) {
        res.status(404).json({ error: 'Temp VC config not found.' });
        return;
      }

      const ownerTag = (req.user!.email ?? 'operator').split('@')[0];
      const room = {
        id: `vc-${Date.now().toString(36)}`,
        name: parsed.data.name || cfg.namingTemplate.replace('{user}', ownerTag),
        ownerTag,
        userCount: 1,
        userLimit: parsed.data.userLimit ?? cfg.defaultUserLimit,
        bitrateKbps: cfg.bitrateKbps,
        privacy: parsed.data.privacy ?? (cfg.defaultPrivacy as 'open' | 'locked' | 'hidden'),
        createdAt: new Date().toISOString(),
      };

      const nextRooms = [room, ...(cfg.activeRoomsJson ?? [])].slice(0, 12);
      const [updated] = await db
        .update(tempVcConfigs)
        .set({ activeRoomsJson: nextRooms, updatedAt: new Date() })
        .where(eq(tempVcConfigs.guildId, guildId))
        .returning();

      res.status(201).json({ room, tempVc: updated });
    } catch (error) {
      console.error('Spawn Temp VC room failed:', error);
      res.status(500).json({ error: 'Could not spawn voice room.' });
    }
  },
);

app.patch(
  '/api/guilds/:guildId/temp-vc/rooms/:roomId',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const roomId = req.params['roomId'];
    const parsed = z
      .object({
        privacy: z.enum(['open', 'locked', 'hidden']).optional(),
        userLimit: z.number().int().min(0).max(99).optional(),
        name: z.string().min(2).max(48).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid room update.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [cfg] = await db
        .select()
        .from(tempVcConfigs)
        .where(eq(tempVcConfigs.guildId, guildId))
        .limit(1);
      if (!cfg) {
        res.status(404).json({ error: 'Temp VC config not found.' });
        return;
      }
      const nextRooms = (cfg.activeRoomsJson ?? []).map((r) =>
        r.id === roomId ? { ...r, ...parsed.data } : r,
      );
      const [updated] = await db
        .update(tempVcConfigs)
        .set({ activeRoomsJson: nextRooms, updatedAt: new Date() })
        .where(eq(tempVcConfigs.guildId, guildId))
        .returning();
      res.json({ tempVc: updated });
    } catch (error) {
      console.error('Update Temp VC room failed:', error);
      res.status(500).json({ error: 'Could not update voice room.' });
    }
  },
);

app.delete(
  '/api/guilds/:guildId/temp-vc/rooms/:roomId',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const roomId = req.params['roomId'];
    try {
      const guildId = res.locals['guildId'] as string;
      const [cfg] = await db
        .select()
        .from(tempVcConfigs)
        .where(eq(tempVcConfigs.guildId, guildId))
        .limit(1);
      if (!cfg) {
        res.status(404).json({ error: 'Temp VC config not found.' });
        return;
      }
      const nextRooms = (cfg.activeRoomsJson ?? []).filter((r) => r.id !== roomId);
      const [updated] = await db
        .update(tempVcConfigs)
        .set({ activeRoomsJson: nextRooms, updatedAt: new Date() })
        .where(eq(tempVcConfigs.guildId, guildId))
        .returning();
      res.json({ tempVc: updated });
    } catch (error) {
      console.error('Delete Temp VC room failed:', error);
      res.status(500).json({ error: 'Could not remove voice room.' });
    }
  },
);

// XIERON-Style Nightmode Control
app.post(
  '/api/guilds/:guildId/nightmode',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        enabled: z.boolean(),
        startHour: z.number().int().min(0).max(23).optional(),
        endHour: z.number().int().min(0).max(23).optional(),
        restrictPerms: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid Nightmode configuration.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(securityConfigs)
        .set({
          nightmodeEnabled: parsed.data.enabled,
          ...(parsed.data.startHour !== undefined ? { nightmodeStartHour: parsed.data.startHour } : {}),
          ...(parsed.data.endHour !== undefined ? { nightmodeEndHour: parsed.data.endHour } : {}),
          ...(parsed.data.restrictPerms !== undefined
            ? { nightmodeRestrictPerms: parsed.data.restrictPerms }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(securityConfigs.guildId, guildId))
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: parsed.data.enabled ? 'Nightmode Activated' : 'Nightmode Disabled',
        details: parsed.data.enabled
          ? `Off-hours admin permission shield active (${updated?.nightmodeStartHour ?? 0}:00–${updated?.nightmodeEndHour ?? 7}:00 UTC).`
          : 'Standard staff permission access restored.',
        severity: parsed.data.enabled ? 'warning' : 'info',
      });

      const securityScore = await recalcAndSaveScore(guildId);
      broadcastGuildEvent(guildId, 'nightmode.updated', {
        nightmodeEnabled: parsed.data.enabled,
        securityScore,
      });
      res.json({ securityConfig: updated, securityScore });
    } catch (error) {
      console.error('Nightmode update failed:', error);
      res.status(500).json({ error: 'Unable to update Nightmode.' });
    }
  },
);

// XIERON-Style Full Server Security Scan
app.post(
  '/api/guilds/:guildId/security-scan',
  requireAuth,
  requireGuildMember,
  async (_req: AuthRequest, res: Response) => {
    try {
      const guildId = res.locals['guildId'] as string;
      const snapshot = await getGuildSnapshot(guildId);
      if (!snapshot || !snapshot.securityConfig) {
        res.status(404).json({ error: 'Server configuration not found.' });
        return;
      }

      const cfg = snapshot.securityConfig;
      const auditCount = (snapshot.branding?.auditChannels ?? []).filter((c) => c.enabled).length;
      const roleCount = snapshot.rolePowers.length;
      const openCritical = snapshot.incidents.filter(
        (i) => i.severity === 'critical' && i.status !== 'resolved',
      ).length;

      const checks = [
        {
          key: 'anti-nuke',
          label: 'Anti-Nuke Core Shield',
          category: 'Defense',
          status: cfg.antiNukeEnabled ? 'pass' : 'fail',
          detail: cfg.antiNukeEnabled
            ? `Active with ${cfg.containmentAction} containment and ${cfg.roleDeleteLimit} max role deletes.`
            : 'Anti-Nuke is disabled. Upgrade plan or enable immediately to prevent mass destruction.',
          fixable: true,
        },
        {
          key: 'anti-raid',
          label: 'Anti-Raid Join Gate',
          category: 'Defense',
          status: cfg.antiRaidEnabled ? 'pass' : 'warn',
          detail: cfg.antiRaidEnabled
            ? `Monitoring ${cfg.joinVelocityLimit} joins / ${cfg.joinWindowSec}s window.`
            : 'Join velocity protection is currently inactive.',
          fixable: true,
        },
        {
          key: 'webhook-guard',
          label: 'Webhook Kill Switch & Vanity Guard',
          category: 'Hardening',
          status: cfg.webhookKillSwitch && cfg.vanityGuardEnabled ? 'pass' : 'warn',
          detail:
            cfg.webhookKillSwitch && cfg.vanityGuardEnabled
              ? 'Both webhook flood kill switch and vanity URL lock are active.'
              : 'Enable both webhook kill switch and vanity guard for zero-nuke parity.',
          fixable: true,
        },
        {
          key: 'role-hierarchy',
          label: 'Role Hierarchy Lock',
          category: 'Permissions',
          status: cfg.roleHierarchyGuard && roleCount >= 3 ? 'pass' : 'warn',
          detail: cfg.roleHierarchyGuard
            ? `Protected across ${roleCount} independent role power profiles.`
            : 'Role hierarchy guard is off; staff edits are less constrained.',
          fixable: true,
        },
        {
          key: 'autologs',
          label: 'Autologs Webhook Suite',
          category: 'Audit',
          status: auditCount >= 5 ? 'pass' : auditCount >= 2 ? 'warn' : 'fail',
          detail: `${auditCount} of 6 dedicated Discord audit log channels enabled.`,
          fixable: true,
        },
        {
          key: 'nightmode',
          label: 'Nightmode Off-Hours Shield',
          category: 'Protection',
          status: cfg.nightmodeEnabled ? 'pass' : 'warn',
          detail: cfg.nightmodeEnabled
            ? `Nightmode window active (${cfg.nightmodeStartHour ?? 0}:00–${cfg.nightmodeEndHour ?? 7}:00 UTC).`
            : 'Nightmode is standing by. Recommended for overnight staff coverage.',
          fixable: false,
        },
        {
          key: 'extra-owners',
          label: 'Extra Owners & Trusted Whitelist',
          category: 'Access',
          status: (cfg.extraOwners?.length ?? 0) > 0 ? 'pass' : 'warn',
          detail: `${cfg.extraOwners?.length ?? 0} extra owner(s) and ${cfg.whitelistUsers?.length ?? 0} whitelisted user(s).`,
          fixable: false,
        },
        {
          key: 'anti-phishing',
          label: 'Anti-Phishing & Bot Verification',
          category: 'Content',
          status: cfg.antiPhishingEnabled && cfg.antiBotEnabled ? 'pass' : 'fail',
          detail:
            cfg.antiPhishingEnabled && cfg.antiBotEnabled
              ? `Heuristic level: ${cfg.scamHeuristicLevel} · ${snapshot.whitelistBots.length} approved bots.`
              : 'Link phishing or bot verification guard is disabled.',
          fixable: true,
        },
        {
          key: 'open-incidents',
          label: 'Unresolved Critical Incidents',
          category: 'Posture',
          status: openCritical === 0 ? 'pass' : 'fail',
          detail:
            openCritical === 0
              ? 'No unresolved critical incidents pending review.'
              : `${openCritical} critical incident(s) require resolution in Security Center.`,
          fixable: false,
        },
      ] as const;

      const passed = checks.filter((c) => c.status === 'pass').length;
      const warnings = checks.filter((c) => c.status === 'warn').length;
      const critical = checks.filter((c) => c.status === 'fail').length;
      const fixableCount = checks.filter((c) => c.status !== 'pass' && c.fixable).length;
      const score = Math.max(20, Math.min(100, Math.round((passed / checks.length) * 100)));

      res.json({
        score,
        passed,
        warnings,
        critical,
        fixableCount,
        scannedAt: new Date().toISOString(),
        checks,
      });
    } catch (error) {
      console.error('Security scan failed:', error);
      res.status(500).json({ error: 'Unable to complete server security scan.' });
    }
  },
);

// Extra Owners CRUD (XIERON-style Anti-Nuke Trusted Co-Owners)
app.post(
  '/api/guilds/:guildId/extra-owners',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        userId: z.string().regex(/^\d{10,22}$/),
        tag: z.string().min(2).max(40),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid Discord User ID (10-22 digits) and username.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [cfg] = await db
        .select()
        .from(securityConfigs)
        .where(eq(securityConfigs.guildId, guildId))
        .limit(1);
      if (!cfg) {
        res.status(404).json({ error: 'Security config not found.' });
        return;
      }
      const existing = Array.isArray(cfg.extraOwners) ? cfg.extraOwners : [];
      const filtered = existing.filter((o) => o.userId !== parsed.data.userId);
      const next = [
        {
          userId: parsed.data.userId,
          tag: parsed.data.tag,
          addedBy: req.user!.email ?? 'Owner',
          addedAt: new Date().toISOString(),
        },
        ...filtered,
      ].slice(0, 15);

      const [updated] = await db
        .update(securityConfigs)
        .set({ extraOwners: next, updatedAt: new Date() })
        .where(eq(securityConfigs.guildId, guildId))
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: 'Extra Owner Added',
        details: `Granted trusted anti-nuke exemption to ${parsed.data.tag} (${parsed.data.userId}).`,
        severity: 'warning',
      });
      res.status(201).json({ extraOwners: updated?.extraOwners ?? next });
    } catch (error) {
      console.error('Add extra owner failed:', error);
      res.status(500).json({ error: 'Could not add extra owner.' });
    }
  },
);

app.delete(
  '/api/guilds/:guildId/extra-owners/:userId',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const userId = req.params['userId'];
    try {
      const guildId = res.locals['guildId'] as string;
      const [cfg] = await db
        .select()
        .from(securityConfigs)
        .where(eq(securityConfigs.guildId, guildId))
        .limit(1);
      if (!cfg) {
        res.status(404).json({ error: 'Security config not found.' });
        return;
      }
      const next = (Array.isArray(cfg.extraOwners) ? cfg.extraOwners : []).filter(
        (o) => o.userId !== userId,
      );
      await db
        .update(securityConfigs)
        .set({ extraOwners: next, updatedAt: new Date() })
        .where(eq(securityConfigs.guildId, guildId));
      res.json({ extraOwners: next });
    } catch (error) {
      console.error('Remove extra owner failed:', error);
      res.status(500).json({ error: 'Could not remove extra owner.' });
    }
  },
);

// Anti-Nuke Whitelist Users CRUD
app.post(
  '/api/guilds/:guildId/whitelist-users',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        userId: z.string().regex(/^\d{10,22}$/),
        tag: z.string().min(2).max(40),
        exemptEvents: z.array(z.string().min(2).max(32)).min(1).max(8),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid Discord ID, name, and at least one exempt event.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [cfg] = await db
        .select()
        .from(securityConfigs)
        .where(eq(securityConfigs.guildId, guildId))
        .limit(1);
      if (!cfg) {
        res.status(404).json({ error: 'Security config not found.' });
        return;
      }
      const existing = Array.isArray(cfg.whitelistUsers) ? cfg.whitelistUsers : [];
      const next = [
        {
          userId: parsed.data.userId,
          tag: parsed.data.tag,
          exemptEvents: parsed.data.exemptEvents,
          addedAt: new Date().toISOString(),
        },
        ...existing.filter((u) => u.userId !== parsed.data.userId),
      ].slice(0, 30);

      await db
        .update(securityConfigs)
        .set({ whitelistUsers: next, updatedAt: new Date() })
        .where(eq(securityConfigs.guildId, guildId));

      await db.insert(auditLogs).values({
        guildId,
        category: 'security',
        actor: req.user!.email ?? 'Operator',
        action: 'Anti-Nuke Whitelist Updated',
        details: `${parsed.data.tag} exempted from ${parsed.data.exemptEvents.join(', ')}.`,
        severity: 'info',
      });
      res.status(201).json({ whitelistUsers: next });
    } catch (error) {
      console.error('Add whitelist user failed:', error);
      res.status(500).json({ error: 'Could not add whitelisted user.' });
    }
  },
);

app.delete(
  '/api/guilds/:guildId/whitelist-users/:userId',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const userId = req.params['userId'];
    try {
      const guildId = res.locals['guildId'] as string;
      const [cfg] = await db
        .select()
        .from(securityConfigs)
        .where(eq(securityConfigs.guildId, guildId))
        .limit(1);
      if (!cfg) {
        res.status(404).json({ error: 'Security config not found.' });
        return;
      }
      const next = (Array.isArray(cfg.whitelistUsers) ? cfg.whitelistUsers : []).filter(
        (u) => u.userId !== userId,
      );
      await db
        .update(securityConfigs)
        .set({ whitelistUsers: next, updatedAt: new Date() })
        .where(eq(securityConfigs.guildId, guildId));
      res.json({ whitelistUsers: next });
    } catch (error) {
      console.error('Remove whitelist user failed:', error);
      res.status(500).json({ error: 'Could not remove whitelisted user.' });
    }
  },
);

// Automation Rules CRUD (Auto-Responder, Auto-React, Custom Roles)
app.post(
  '/api/guilds/:guildId/automation-rules',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        ruleType: z.enum(['autoresponder', 'autoreact', 'custom_role']),
        triggerText: z.string().min(1).max(60),
        responseText: z.string().max(240).optional(),
        colorHex: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide valid trigger and response values.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [created] = await db
        .insert(guildAutomationRules)
        .values({
          guildId,
          ruleType: parsed.data.ruleType,
          triggerText: parsed.data.triggerText.trim(),
          responseText: (parsed.data.responseText ?? '').trim(),
          colorHex: parsed.data.colorHex ?? '#2563EB',
          enabled: true,
        })
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'modules',
        actor: req.user!.email ?? 'Operator',
        action: `Automation Rule Added (${parsed.data.ruleType})`,
        details: `Trigger: "${parsed.data.triggerText.trim()}"`,
        severity: 'info',
      });
      res.status(201).json({ rule: created });
    } catch (error) {
      console.error('Create automation rule failed:', error);
      res.status(500).json({ error: 'Could not save automation rule.' });
    }
  },
);

app.patch(
  '/api/guilds/:guildId/automation-rules/:id',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const id = Number(req.params['id']);
    const parsed = z.object({ enabled: z.boolean() }).safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Invalid automation rule update.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(guildAutomationRules)
        .set({ enabled: parsed.data.enabled })
        .where(and(eq(guildAutomationRules.id, id), eq(guildAutomationRules.guildId, guildId)))
        .returning();
      res.json({ rule: updated });
    } catch (error) {
      console.error('Update automation rule failed:', error);
      res.status(500).json({ error: 'Could not toggle rule.' });
    }
  },
);

app.delete(
  '/api/guilds/:guildId/automation-rules/:id',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid rule ID.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      await db
        .delete(guildAutomationRules)
        .where(and(eq(guildAutomationRules.id, id), eq(guildAutomationRules.guildId, guildId)));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete automation rule failed:', error);
      res.status(500).json({ error: 'Could not delete rule.' });
    }
  },
);

// Server Members Directory & Direct Ban/Unban/Kick/Timeout/Warn/Quarantine
app.post(
  '/api/guilds/:guildId/members',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        discordId: z.string().regex(/^\d{10,22}$/),
        username: z.string().min(2).max(40),
        displayName: z.string().min(1).max(48).optional(),
        isBot: z.boolean().optional(),
        rolesJson: z.array(z.string().max(40)).max(12).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid Discord User ID (10-22 digits) and username.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const defaultRole = parsed.data.isBot ? 'Verified Bot' : 'Member';
      const [created] = await db
        .insert(guildDirectoryMembers)
        .values({
          guildId,
          discordId: parsed.data.discordId,
          username: parsed.data.username.trim(),
          displayName: (parsed.data.displayName || parsed.data.username).trim(),
          isBot: parsed.data.isBot ?? false,
          status: 'active',
          rolesJson: parsed.data.rolesJson?.length ? parsed.data.rolesJson : [defaultRole],
          lastActionReason: '',
        })
        .onConflictDoUpdate({
          target: [guildDirectoryMembers.guildId, guildDirectoryMembers.discordId],
          set: {
            username: parsed.data.username.trim(),
            displayName: (parsed.data.displayName || parsed.data.username).trim(),
            isBot: parsed.data.isBot ?? false,
          },
        })
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'moderation',
        actor: req.user!.email ?? 'Operator',
        action: 'Member Synced to Directory',
        details: `${parsed.data.username} (${parsed.data.discordId}) added with role ${defaultRole}.`,
        severity: 'info',
      });
      res.status(201).json({ member: created });
    } catch (error) {
      console.error('Add member failed:', error);
      res.status(500).json({ error: 'Could not add member record.' });
    }
  },
);

app.post(
  '/api/guilds/:guildId/members/:memberId/action',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const memberId = Number(req.params['memberId']);
    const parsed = z
      .object({
        action: z.enum(['ban', 'unban', 'kick', 'timeout', 'warn', 'quarantine', 'restore']),
        reason: z.string().min(2).max(200).optional(),
        duration: z.string().max(40).optional(),
      })
      .safeParse(req.body);
    if (!Number.isInteger(memberId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid moderation action request.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [member] = await db
        .select()
        .from(guildDirectoryMembers)
        .where(and(eq(guildDirectoryMembers.id, memberId), eq(guildDirectoryMembers.guildId, guildId)))
        .limit(1);
      if (!member) {
        res.status(404).json({ error: 'Member not found in this server.' });
        return;
      }

      const reason = parsed.data.reason?.trim() || `${parsed.data.action.toUpperCase()} executed from dashboard`;
      const duration =
        parsed.data.duration?.trim() ||
        (parsed.data.action === 'ban'
          ? 'Permanent'
          : parsed.data.action === 'timeout'
            ? '24 hours'
            : parsed.data.action === 'quarantine'
              ? 'Pending Review'
              : 'Record');

      const nextStatusMap: Record<string, string> = {
        ban: 'banned',
        unban: 'active',
        kick: 'kicked',
        timeout: 'timed_out',
        warn: member.status,
        quarantine: 'quarantined',
        restore: 'active',
      };
      const nextStatus = nextStatusMap[parsed.data.action] ?? 'active';
      const nextRoles =
        parsed.data.action === 'ban' || parsed.data.action === 'kick'
          ? []
          : parsed.data.action === 'quarantine'
            ? ['Quarantine']
            : parsed.data.action === 'unban' || parsed.data.action === 'restore'
              ? member.isBot
                ? ['Verified Bot']
                : ['Member']
              : member.rolesJson;

      const [updated] = await db
        .update(guildDirectoryMembers)
        .set({
          status: nextStatus,
          rolesJson: nextRoles,
          lastActionReason: parsed.data.action === 'unban' || parsed.data.action === 'restore' ? '' : reason,
        })
        .where(and(eq(guildDirectoryMembers.id, memberId), eq(guildDirectoryMembers.guildId, guildId)))
        .returning();

      const [{ maxCase }] = await db
        .select({ maxCase: sql<number>`coalesce(max(${moderationCases.caseNumber}), 1000)` })
        .from(moderationCases)
        .where(eq(moderationCases.guildId, guildId));
      const nextCaseNumber = Number(maxCase) + 1;

      await db.insert(moderationCases).values({
        guildId,
        caseNumber: nextCaseNumber,
        action: parsed.data.action,
        targetUser: member.displayName,
        targetId: member.discordId,
        moderator: req.user!.email ?? 'Operator',
        reason,
        evidence: `Dashboard Member Control · Status -> ${nextStatus}`,
        duration,
        appealStatus: 'none',
      });

      await db.insert(auditLogs).values({
        guildId,
        category: 'moderation',
        actor: req.user!.email ?? 'Operator',
        action: `Member ${parsed.data.action.toUpperCase()} (${member.displayName})`,
        details: `${reason} · Case #${nextCaseNumber}`,
        severity: parsed.data.action === 'ban' || parsed.data.action === 'quarantine' ? 'critical' : 'warning',
      });

      broadcastGuildEvent(guildId, 'member.updated', { member: updated });
      res.json({ member: updated, caseNumber: nextCaseNumber });
    } catch (error) {
      console.error('Member action failed:', error);
      res.status(500).json({ error: 'Could not apply moderation action.' });
    }
  },
);

app.patch(
  '/api/guilds/:guildId/members/:memberId/roles',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const memberId = Number(req.params['memberId']);
    const parsed = z.object({ rolesJson: z.array(z.string().min(1).max(40)).max(15) }).safeParse(req.body);
    if (!Number.isInteger(memberId) || !parsed.success) {
      res.status(400).json({ error: 'Provide a valid role list.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [updated] = await db
        .update(guildDirectoryMembers)
        .set({ rolesJson: parsed.data.rolesJson })
        .where(and(eq(guildDirectoryMembers.id, memberId), eq(guildDirectoryMembers.guildId, guildId)))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Member not found.' });
        return;
      }
      await db.insert(auditLogs).values({
        guildId,
        category: 'config',
        actor: req.user!.email ?? 'Operator',
        action: `Roles Updated (${updated.displayName})`,
        details: `Assigned: ${parsed.data.rolesJson.join(', ') || 'None'}`,
        severity: 'info',
      });
      res.json({ member: updated });
    } catch (error) {
      console.error('Update member roles failed:', error);
      res.status(500).json({ error: 'Could not update member roles.' });
    }
  },
);

// Server Roles & Autorole Binding CRUD
app.post(
  '/api/guilds/:guildId/server-roles',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const parsed = z
      .object({
        roleName: z.string().min(2).max(40),
        colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        position: z.number().int().min(1).max(100).optional(),
        isStaff: z.boolean().optional(),
        permissionsSummary: z.string().min(2).max(160).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid role name and settings.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [created] = await db
        .insert(guildServerRoles)
        .values({
          guildId,
          roleName: parsed.data.roleName.trim(),
          colorHex: parsed.data.colorHex ?? '#DC2626',
          position: parsed.data.position ?? 30,
          isStaff: parsed.data.isStaff ?? false,
          isAutoHuman: false,
          isAutoBot: false,
          memberCount: 0,
          permissionsSummary: parsed.data.permissionsSummary ?? 'Read Messages, Send Messages',
        })
        .onConflictDoUpdate({
          target: [guildServerRoles.guildId, guildServerRoles.roleName],
          set: {
            colorHex: parsed.data.colorHex ?? '#DC2626',
            position: parsed.data.position ?? 30,
            isStaff: parsed.data.isStaff ?? false,
            permissionsSummary: parsed.data.permissionsSummary ?? 'Read Messages, Send Messages',
          },
        })
        .returning();

      await db.insert(auditLogs).values({
        guildId,
        category: 'config',
        actor: req.user!.email ?? 'Operator',
        action: `Server Role Created (${parsed.data.roleName.trim()})`,
        details: `Color ${parsed.data.colorHex ?? '#DC2626'} · Staff: ${parsed.data.isStaff ? 'Yes' : 'No'}`,
        severity: 'info',
      });
      res.status(201).json({ role: created });
    } catch (error) {
      console.error('Create server role failed:', error);
      res.status(500).json({ error: 'Could not create server role.' });
    }
  },
);

app.patch(
  '/api/guilds/:guildId/server-roles/:roleId',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const roleId = Number(req.params['roleId']);
    const parsed = z
      .object({
        isAutoHuman: z.boolean().optional(),
        isAutoBot: z.boolean().optional(),
        colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        isStaff: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!Number.isInteger(roleId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid role update.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      const [target] = await db
        .select()
        .from(guildServerRoles)
        .where(and(eq(guildServerRoles.id, roleId), eq(guildServerRoles.guildId, guildId)))
        .limit(1);
      if (!target) {
        res.status(404).json({ error: 'Role not found.' });
        return;
      }

      if (parsed.data.isAutoHuman === true) {
        await db
          .update(guildServerRoles)
          .set({ isAutoHuman: false })
          .where(eq(guildServerRoles.guildId, guildId));
      }
      if (parsed.data.isAutoBot === true) {
        await db
          .update(guildServerRoles)
          .set({ isAutoBot: false })
          .where(eq(guildServerRoles.guildId, guildId));
      }

      const [updated] = await db
        .update(guildServerRoles)
        .set({ ...parsed.data })
        .where(and(eq(guildServerRoles.id, roleId), eq(guildServerRoles.guildId, guildId)))
        .returning();

      // Mirror selection into autoRole module config
      if (parsed.data.isAutoHuman !== undefined || parsed.data.isAutoBot !== undefined) {
        const [mod] = await db
          .select()
          .from(guildModules)
          .where(and(eq(guildModules.guildId, guildId), eq(guildModules.moduleKey, 'autoRole')))
          .limit(1);
        const existingCfg = (mod?.configJson ?? {}) as Record<string, unknown>;
        const nextCfg = {
          ...existingCfg,
          ...(parsed.data.isAutoHuman ? { humanRole: `@${target.roleName}` } : {}),
          ...(parsed.data.isAutoBot ? { botRole: `@${target.roleName}` } : {}),
        };
        await db
          .insert(guildModules)
          .values({ guildId, moduleKey: 'autoRole', enabled: true, configJson: nextCfg, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: [guildModules.guildId, guildModules.moduleKey],
            set: { enabled: true, configJson: nextCfg, updatedAt: new Date() },
          });
      }

      res.json({ role: updated });
    } catch (error) {
      console.error('Update server role failed:', error);
      res.status(500).json({ error: 'Could not update role.' });
    }
  },
);

app.delete(
  '/api/guilds/:guildId/server-roles/:roleId',
  requireAuth,
  requireGuildMember,
  async (req: AuthRequest, res: Response) => {
    const roleId = Number(req.params['roleId']);
    if (!Number.isInteger(roleId)) {
      res.status(400).json({ error: 'Invalid role ID.' });
      return;
    }
    try {
      const guildId = res.locals['guildId'] as string;
      await db
        .delete(guildServerRoles)
        .where(and(eq(guildServerRoles.id, roleId), eq(guildServerRoles.guildId, guildId)));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete server role failed:', error);
      res.status(500).json({ error: 'Could not delete role.' });
    }
  },
);

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  server.listen(port, '0.0.0.0', () => {
    console.log(`AONIX CORE server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
