import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  users,
  guilds,
  guildMembers,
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
} from './schema.ts';
import {
  AONIX_BOT_LOGO_URL,
  DEFAULT_AUDIT_CHANNELS,
  DEFAULT_BUTTON_CONFIGS,
  DEFAULT_ROLE_POWER_PRESETS,
  DEFAULT_TEMP_VC_BUTTONS,
  MODULE_CATALOG,
  PLANS,
  type PlanTier,
} from '../../packages/shared/src/plans.ts';
import {
  calculateSecurityScore,
  fingerprintLicenseKey,
} from '../../packages/security/src/engine.ts';

function handleDbError(context: string, error: unknown): never {
  console.error(`Database error [${context}]:`, error);
  throw new Error('Database operation failed. Please try again.', { cause: error });
}

export async function upsertUser(uid: string, email: string, displayName?: string) {
  try {
    const cleanName = (displayName || email.split('@')[0] || 'Operator').slice(0, 60);
    const [user] = await db
      .insert(users)
      .values({ uid, email, displayName: cleanName, role: 'admin' })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName: cleanName },
      })
      .returning();
    return user;
  } catch (error) {
    handleDbError('upsertUser', error);
  }
}

export async function ensureStarterGuildsForUser(uid: string, email: string) {
  try {
    const existing = await db
      .select({ guildId: guildMembers.guildId })
      .from(guildMembers)
      .where(eq(guildMembers.userUid, uid));

    if (existing.length > 0) {
      return;
    }

    const suffix = uid.slice(0, 6).toLowerCase().replace(/[^a-z0-9]/g, 'x');
    const primaryGuildId = `aonix-sec-${suffix}`;
    const secondaryGuildId = `aonix-ops-${suffix}`;

    await createGuildWithDefaults({
      guildId: primaryGuildId,
      ownerUid: uid,
      ownerEmail: email,
      name: 'Sentinel Security Hub',
      description: 'Primary engineering community protected by multi-signal anti-nuke rules.',
      memberCount: 14820,
      onlineCount: 2410,
      iconInitials: 'SS',
      bannerUrl: '/src/assets/images/aonix_banner_obsidian_1798179108042.jpg',
      accentColor: '#DC2626',
      iconTheme: 'obsidian',
      plan: 'PREMIUM',
      seedRichData: true,
    });

    await createGuildWithDefaults({
      guildId: secondaryGuildId,
      ownerUid: uid,
      ownerEmail: email,
      name: 'Northstar Ops Network',
      description: 'Independent operations server verifying strict tenant separation.',
      memberCount: 3940,
      onlineCount: 682,
      iconInitials: 'NO',
      bannerUrl: '/src/assets/images/aonix_banner_steel_1798179109418.jpg',
      accentColor: '#EF4444',
      iconTheme: 'steel',
      plan: 'PRO',
      seedRichData: true,
    });
  } catch (error) {
    handleDbError('ensureStarterGuildsForUser', error);
  }
}

export async function createGuildWithDefaults(params: {
  guildId: string;
  ownerUid: string;
  ownerEmail: string;
  name: string;
  description?: string;
  memberCount?: number;
  onlineCount?: number;
  iconInitials?: string;
  bannerUrl?: string;
  accentColor?: string;
  iconTheme?: string;
  plan?: PlanTier;
  seedRichData?: boolean;
}) {
  const plan: PlanTier = params.plan ?? 'FREE';
  const planDef = PLANS[plan];
  const initials =
    params.iconInitials ||
    params.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') ||
    'AX';

  const defaultConfig = {
    guildId: params.guildId,
    antiNukeEnabled: plan === 'PREMIUM' || plan === 'ULTIMATE',
    channelDeleteLimit: 3,
    channelCreateLimit: 5,
    roleDeleteLimit: 2,
    roleModifyLimit: 4,
    massBanLimit: 3,
    massKickLimit: 4,
    webhookAbuseLimit: 2,
    dangerousPermGuard: true,
    containmentAction: 'quarantine',
    antiNukeWindowSec: 60,
    requireMultiSignal: true,
    autoRollbackSafe: true,
    antiRaidEnabled: plan === 'PREMIUM' || plan === 'ULTIMATE',
    joinVelocityLimit: 12,
    joinWindowSec: 15,
    minAccountAgeDays: 7,
    autoLockdownEnabled: true,
    autoVerificationMode: 'high',
    raidRestrictionMinutes: 30,
    antiBotEnabled: true,
    requireBotVerification: true,
    unauthorizedBotAction: 'quarantine',
    antiPhishingEnabled: true,
    blockMaliciousLinks: true,
    blockSuspiciousAttachments: true,
    scamHeuristicLevel: 'strict',
    blockedDomains: ['free-nitro-claim.example', 'discorcl-airdrop.example'],
    allowedDomains: ['discord.com', 'github.com'],
    antiSpamEnabled: true,
    messageRateLimit: 6,
    mentionSpamLimit: 5,
    emojiSpamLimit: 10,
    duplicateWindowSec: 20,
    floodProtection: true,
    spamPunishment: 'timeout',
  };

  const score = calculateSecurityScore(defaultConfig, 0, false);

  await db
    .insert(guilds)
    .values({
      guildId: params.guildId,
      ownerUid: params.ownerUid,
      name: params.name,
      description: params.description ?? '',
      memberCount: params.memberCount ?? 120,
      onlineCount: params.onlineCount ?? 28,
      iconInitials: initials,
      bannerUrl: params.bannerUrl ?? '/src/assets/images/aonix_banner_obsidian_1798179108042.jpg',
      accentColor: params.accentColor ?? '#DC2626',
      iconTheme: params.iconTheme ?? 'obsidian',
      plan,
      planStatus: 'active',
      lockdownActive: false,
      verificationLevel: 'high',
      securityScore: score,
    })
    .onConflictDoNothing();

  await db
    .insert(guildMembers)
    .values({
      guildId: params.guildId,
      userUid: params.ownerUid,
      email: params.ownerEmail,
      role: 'owner',
    })
    .onConflictDoNothing();

  await db.insert(securityConfigs).values(defaultConfig).onConflictDoNothing();

  await db
    .insert(customBranding)
    .values({
      guildId: params.guildId,
      embedTitlePrefix: params.name.toUpperCase(),
      embedFooter: `Protected by AONIX CORE · ${params.name}`,
      embedColorHex: params.accentColor ?? '#DC2626',
      dashboardTheme: params.iconTheme ?? 'obsidian',
      iconStyle: 'geometric',
      fallbackMode: 'label-prefix',
      serverLogoUrl: AONIX_BOT_LOGO_URL,
      bannerUrl: params.bannerUrl ?? '/src/assets/images/aonix_banner_obsidian_1798179108042.jpg',
      buttonConfigs: DEFAULT_BUTTON_CONFIGS,
      auditChannels: DEFAULT_AUDIT_CHANNELS,
    })
    .onConflictDoNothing();

  for (const preset of DEFAULT_ROLE_POWER_PRESETS) {
    await db
      .insert(guildRolePowers)
      .values({ guildId: params.guildId, ...preset })
      .onConflictDoNothing();
  }

  await db
    .insert(tempVcConfigs)
    .values({
      guildId: params.guildId,
      enabled: true,
      categoryName: 'AONIX Voice Hubs',
      hubChannelName: 'Join to Create',
      namingTemplate: "{user}'s Room",
      defaultUserLimit: 6,
      bitrateKbps: 96,
      defaultPrivacy: 'open',
      autoDeleteDelaySec: 15,
      controlButtonsJson: DEFAULT_TEMP_VC_BUTTONS,
      activeRoomsJson: [
        {
          id: `vc-${params.guildId.slice(-4)}-1`,
          name: "Ops Briefing Room",
          ownerTag: params.ownerEmail.split('@')[0] || 'owner',
          userCount: 3,
          userLimit: 8,
          bitrateKbps: 128,
          privacy: 'open',
          createdAt: new Date().toISOString(),
        },
      ],
    })
    .onConflictDoNothing();

  await db
    .insert(subscriptions)
    .values({
      guildId: params.guildId,
      plan,
      status: 'active',
      billingCycle: 'monthly',
      amountCents: planDef.monthlyPriceCents,
      currency: 'USD',
      licenseKeyFingerprint: fingerprintLicenseKey(params.guildId, plan),
      cancelAtPeriodEnd: false,
      currentPeriodEnd: new Date(Date.now() + 30 * 86400_000),
    })
    .onConflictDoNothing();

  await db
    .insert(musicStates)
    .values({
      guildId: params.guildId,
      currentTrack: {
        id: `trk-${params.guildId}-1`,
        title: 'Midnight Telemetry',
        artist: 'Kestrel Audio',
        durationSec: 234,
        elapsedSec: 68,
        source: 'Authorized Stream',
        requestedBy: 'Elena Vance',
      },
      queueJson: [
        {
          id: `trk-${params.guildId}-2`,
          title: 'Cold Glass Horizon',
          artist: 'Nordic Pulse',
          durationSec: 198,
          source: 'Authorized Stream',
          requestedBy: 'Marcus Chen',
        },
        {
          id: `trk-${params.guildId}-3`,
          title: 'Static Harbor',
          artist: 'Soraia Ensemble',
          durationSec: 271,
          source: 'Authorized Stream',
          requestedBy: 'Priya Nair',
        },
      ],
      volume: 68,
      loopMode: 'off',
      shuffle: false,
      autoplay: true,
      paused: false,
      voiceChannel: 'Main Lounge Audio',
    })
    .onConflictDoNothing();

  const enabledByDefault = new Set(['autoMod', 'welcome', 'autoRole', 'tickets', 'logging', 'backups']);
  for (const mod of MODULE_CATALOG) {
    await db
      .insert(guildModules)
      .values({
        guildId: params.guildId,
        moduleKey: mod.key,
        enabled: enabledByDefault.has(mod.key),
        configJson: {
          channel: mod.category === 'Security' ? '#security-logs' : '#general',
          strictness: 'balanced',
        },
      })
      .onConflictDoNothing();
  }

  if (params.seedRichData) {
    await db
      .insert(whitelistBots)
      .values([
        {
          guildId: params.guildId,
          botId: '104928174620192831',
          botName: 'AONIX Guard Relay',
          verifiedBy: params.ownerEmail,
          permissionsSummary: 'Audit Log Read, Timeout, Manage Roles (Scoped)',
        },
        {
          guildId: params.guildId,
          botId: '108844291044551290',
          botName: 'StatusBridge Official',
          verifiedBy: params.ownerEmail,
          permissionsSummary: 'Send Embeds, Read Channels',
        },
      ])
      .onConflictDoNothing();

    await db.insert(securityIncidents).values([
      {
        guildId: params.guildId,
        incidentCode: 'INC-4082',
        type: 'anti_nuke',
        severity: 'critical',
        status: 'contained',
        title: 'Correlated webhook creation & channel delete burst',
        summary: 'Two independent signals crossed threshold inside 45s. Actor quarantined and role permissions preserved.',
        actorTag: 'ops_temp#0192',
        signalCount: 3,
        evidenceJson: {
          deletedChannels: 3,
          createdWebhooks: 2,
          windowSeconds: 45,
          policy: 'multi-signal-required',
        },
        rollbackAvailable: true,
      },
      {
        guildId: params.guildId,
        incidentCode: 'INC-4079',
        type: 'anti_phishing',
        severity: 'high',
        status: 'resolved',
        title: 'Blocked credential-harvest link across 4 channels',
        summary: 'Heuristic scanner quarantined message payloads and flagged sender for moderator review.',
        actorTag: 'nitro_drop_98',
        signalCount: 2,
        evidenceJson: {
          matchedPattern: 'free-nitro-claim',
          channelsAffected: 4,
        },
        rollbackAvailable: false,
        resolvedBy: params.ownerEmail,
      },
    ]);

    await db.insert(moderationCases).values([
      {
        guildId: params.guildId,
        caseNumber: 1041,
        action: 'quarantine',
        targetUser: 'ops_temp#0192',
        targetId: '882910441928374650',
        moderator: 'AONIX Engine',
        reason: 'Multi-signal anti-nuke containment',
        evidence: 'INC-4082 · 3 channel deletes + 2 webhooks in 45s',
        duration: 'Pending Review',
        appealStatus: 'open',
      },
      {
        guildId: params.guildId,
        caseNumber: 1040,
        action: 'timeout',
        targetUser: 'vortex_promo',
        targetId: '774820193847561029',
        moderator: params.ownerEmail,
        reason: 'Repeated unsolicited link spam',
        evidence: '6 duplicate messages in #general within 12s',
        duration: '24 hours',
        appealStatus: 'none',
      },
      {
        guildId: params.guildId,
        caseNumber: 1039,
        action: 'warn',
        targetUser: 'kai_dev',
        targetId: '662910483920194857',
        moderator: params.ownerEmail,
        reason: 'Excessive role mention',
        evidence: '8 user mentions in a single message',
        duration: 'Record',
        appealStatus: 'none',
      },
    ]);

    await db.insert(auditLogs).values([
      {
        guildId: params.guildId,
        category: 'security',
        actor: 'AONIX Engine',
        action: 'Containment Applied',
        details: 'Quarantined ops_temp#0192 following correlated burst (INC-4082).',
        severity: 'warning',
      },
      {
        guildId: params.guildId,
        category: 'config',
        actor: params.ownerEmail,
        action: 'Anti-Raid Threshold Updated',
        details: 'Join velocity limit confirmed at 12 joins per 15 seconds.',
        severity: 'info',
      },
      {
        guildId: params.guildId,
        category: 'branding',
        actor: params.ownerEmail,
        action: 'Theme Synchronized',
        details: `Applied ${params.iconTheme ?? 'obsidian'} visual preset for embeds.`,
        severity: 'info',
      },
    ]);

    if (planDef.monthlyPriceCents > 0) {
      await db.insert(billingHistory).values({
        guildId: params.guildId,
        invoiceNumber: `INV-${params.guildId.slice(-4).toUpperCase()}-001`,
        plan,
        amountCents: planDef.monthlyPriceCents,
        status: 'paid',
      });
    }

    await db.insert(tickets).values([
      {
        guildId: params.guildId,
        ticketNumber: 208,
        author: 'nina_k',
        category: 'Appeal',
        subject: 'False positive link filter in #resources',
        status: 'open',
      },
      {
        guildId: params.guildId,
        ticketNumber: 207,
        author: 'daniel_r',
        category: 'Access',
        subject: 'Request staging moderator role',
        status: 'in_progress',
      },
    ]);

    await db.insert(giveaways).values({
      guildId: params.guildId,
      title: 'Community Contributor Spotlight',
      prize: 'Annual Pro Server Seat',
      winnersCount: 2,
      participantsCount: 148,
      status: 'active',
      endsAt: new Date(Date.now() + 5 * 86400_000),
    });

    await db.insert(guildAutomationRules).values([
      {
        guildId: params.guildId,
        ruleType: 'autoresponder',
        triggerText: 'rules',
        responseText: '[SHIELD] Please review #server-rules before posting links or inviting bots.',
        colorHex: '#DC2626',
        enabled: true,
      },
      {
        guildId: params.guildId,
        ruleType: 'autoreact',
        triggerText: 'security alert',
        responseText: '[ALERT]',
        colorHex: '#F59E0B',
        enabled: true,
      },
      {
        guildId: params.guildId,
        ruleType: 'custom_role',
        triggerText: 'VIP Guardian',
        responseText: 'Member Booster / Trusted Contributor',
        colorHex: '#EF4444',
        enabled: true,
      },
    ]);
  }
}

export async function listGuildsForUser(uid: string) {
  try {
    return await db
      .select({
        guildId: guilds.guildId,
        name: guilds.name,
        description: guilds.description,
        memberCount: guilds.memberCount,
        onlineCount: guilds.onlineCount,
        iconInitials: guilds.iconInitials,
        logoUrl: guilds.logoUrl,
        bannerUrl: guilds.bannerUrl,
        accentColor: guilds.accentColor,
        iconTheme: guilds.iconTheme,
        plan: guilds.plan,
        planStatus: guilds.planStatus,
        lockdownActive: guilds.lockdownActive,
        verificationLevel: guilds.verificationLevel,
        securityScore: guilds.securityScore,
        role: guildMembers.role,
      })
      .from(guilds)
      .innerJoin(guildMembers, eq(guilds.guildId, guildMembers.guildId))
      .where(eq(guildMembers.userUid, uid))
      .orderBy(desc(guilds.memberCount));
  } catch (error) {
    handleDbError('listGuildsForUser', error);
  }
}

export async function verifyGuildAccess(guildId: string, uid: string): Promise<string | null> {
  try {
    const [member] = await db
      .select({ role: guildMembers.role })
      .from(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.userUid, uid)))
      .limit(1);
    return member?.role ?? null;
  } catch (error) {
    handleDbError('verifyGuildAccess', error);
  }
}

export async function getGuildSnapshot(guildId: string) {
  try {
    const [
      guildRows,
      configRows,
      incidentRows,
      caseRows,
      logRows,
      musicRows,
      moduleRows,
      brandingRows,
      subRows,
      invoiceRows,
      botRows,
      ticketRows,
      giveawayRows,
      rolePowerRows,
      tempVcRows,
      automationRuleRows,
      directoryMemberRows,
      serverRoleRows,
    ] = await Promise.all([
      db.select().from(guilds).where(eq(guilds.guildId, guildId)).limit(1),
      db.select().from(securityConfigs).where(eq(securityConfigs.guildId, guildId)).limit(1),
      db
        .select()
        .from(securityIncidents)
        .where(eq(securityIncidents.guildId, guildId))
        .orderBy(desc(securityIncidents.createdAt))
        .limit(40),
      db
        .select()
        .from(moderationCases)
        .where(eq(moderationCases.guildId, guildId))
        .orderBy(desc(moderationCases.caseNumber))
        .limit(50),
      db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.guildId, guildId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(60),
      db.select().from(musicStates).where(eq(musicStates.guildId, guildId)).limit(1),
      db.select().from(guildModules).where(eq(guildModules.guildId, guildId)),
      db.select().from(customBranding).where(eq(customBranding.guildId, guildId)).limit(1),
      db.select().from(subscriptions).where(eq(subscriptions.guildId, guildId)).limit(1),
      db
        .select()
        .from(billingHistory)
        .where(eq(billingHistory.guildId, guildId))
        .orderBy(desc(billingHistory.issuedAt))
        .limit(25),
      db.select().from(whitelistBots).where(eq(whitelistBots.guildId, guildId)),
      db
        .select()
        .from(tickets)
        .where(eq(tickets.guildId, guildId))
        .orderBy(desc(tickets.createdAt))
        .limit(30),
      db
        .select()
        .from(giveaways)
        .where(eq(giveaways.guildId, guildId))
        .orderBy(desc(giveaways.createdAt))
        .limit(20),
      db
        .select()
        .from(guildRolePowers)
        .where(eq(guildRolePowers.guildId, guildId))
        .orderBy(desc(guildRolePowers.priority)),
      db.select().from(tempVcConfigs).where(eq(tempVcConfigs.guildId, guildId)).limit(1),
      db
        .select()
        .from(guildAutomationRules)
        .where(eq(guildAutomationRules.guildId, guildId))
        .orderBy(desc(guildAutomationRules.createdAt)),
      db
        .select()
        .from(guildDirectoryMembers)
        .where(eq(guildDirectoryMembers.guildId, guildId))
        .orderBy(desc(guildDirectoryMembers.joinedAt)),
      db
        .select()
        .from(guildServerRoles)
        .where(eq(guildServerRoles.guildId, guildId))
        .orderBy(desc(guildServerRoles.position)),
    ]);

    if (!guildRows[0]) {
      return null;
    }

    // Backfill defaults gracefully for guilds created before this schema upgrade
    let finalRolePowers = rolePowerRows;
    if (finalRolePowers.length === 0) {
      for (const preset of DEFAULT_ROLE_POWER_PRESETS) {
        await db
          .insert(guildRolePowers)
          .values({ guildId, ...preset })
          .onConflictDoNothing();
      }
      finalRolePowers = await db
        .select()
        .from(guildRolePowers)
        .where(eq(guildRolePowers.guildId, guildId))
        .orderBy(desc(guildRolePowers.priority));
    }

    let finalTempVc = tempVcRows[0] ?? null;
    if (!finalTempVc) {
      const inserted = await db
        .insert(tempVcConfigs)
        .values({
          guildId,
          enabled: true,
          categoryName: 'AONIX Voice Hubs',
          hubChannelName: 'Join to Create',
          namingTemplate: "{user}'s Room",
          defaultUserLimit: 6,
          bitrateKbps: 96,
          defaultPrivacy: 'open',
          autoDeleteDelaySec: 15,
          controlButtonsJson: DEFAULT_TEMP_VC_BUTTONS,
          activeRoomsJson: [],
        })
        .onConflictDoNothing()
        .returning();
      finalTempVc = inserted[0] ?? null;
    }

    const branding = brandingRows[0]
      ? {
          ...brandingRows[0],
          serverLogoUrl: brandingRows[0].serverLogoUrl || AONIX_BOT_LOGO_URL,
          buttonConfigs:
            brandingRows[0].buttonConfigs && Object.keys(brandingRows[0].buttonConfigs).length > 0
              ? { ...DEFAULT_BUTTON_CONFIGS, ...brandingRows[0].buttonConfigs }
              : DEFAULT_BUTTON_CONFIGS,
          auditChannels:
            brandingRows[0].auditChannels && brandingRows[0].auditChannels.length > 0
              ? brandingRows[0].auditChannels
              : DEFAULT_AUDIT_CHANNELS,
        }
      : null;

    // Backfill realistic server roles & member directory for existing/new guilds
    let finalServerRoles = serverRoleRows;
    if (finalServerRoles.length === 0) {
      const seedRoles = [
        { guildId, roleName: 'Server Owner', colorHex: '#EF4444', position: 100, isAutoHuman: false, isAutoBot: false, isStaff: true, memberCount: 1, permissionsSummary: 'Administrator (Full Control)' },
        { guildId, roleName: 'Co-Owner', colorHex: '#DC2626', position: 90, isAutoHuman: false, isAutoBot: false, isStaff: true, memberCount: 2, permissionsSummary: 'Manage Server, Roles, Ban, Anti-Nuke' },
        { guildId, roleName: 'Security Admin', colorHex: '#B91C1C', position: 80, isAutoHuman: false, isAutoBot: false, isStaff: true, memberCount: 5, permissionsSummary: 'Ban, Kick, Timeout, Audit Logs' },
        { guildId, roleName: 'Moderator', colorHex: '#FFFFFF', position: 60, isAutoHuman: false, isAutoBot: false, isStaff: true, memberCount: 14, permissionsSummary: 'Kick, Timeout, Warn, Purge Messages' },
        { guildId, roleName: 'VIP Guardian', colorHex: '#F87171', position: 40, isAutoHuman: false, isAutoBot: false, isStaff: false, memberCount: 68, permissionsSummary: 'Custom VC, Embed Links, Attach Files' },
        { guildId, roleName: 'Member', colorHex: '#E4E4E7', position: 20, isAutoHuman: true, isAutoBot: false, isStaff: false, memberCount: Math.max(10, guildRows[0].memberCount - 95), permissionsSummary: 'Read Messages, Send Messages, Voice' },
        { guildId, roleName: 'Verified Bot', colorHex: '#A1A1AA', position: 15, isAutoHuman: false, isAutoBot: true, isStaff: false, memberCount: Math.max(2, botRows.length), permissionsSummary: 'Scoped Bot Permissions Only' },
        { guildId, roleName: 'Quarantine', colorHex: '#71717A', position: 1, isAutoHuman: false, isAutoBot: false, isStaff: false, memberCount: 1, permissionsSummary: 'Restricted (Appeal Channel Only)' },
      ];
      for (const r of seedRoles) {
        await db.insert(guildServerRoles).values(r).onConflictDoNothing();
      }
      finalServerRoles = await db
        .select()
        .from(guildServerRoles)
        .where(eq(guildServerRoles.guildId, guildId))
        .orderBy(desc(guildServerRoles.position));
    }

    let finalDirectoryMembers = directoryMemberRows;
    if (finalDirectoryMembers.length === 0) {
      const seedMembers = [
        { guildId, discordId: '109283746501928374', username: 'rahan_ops', displayName: 'Rahan', isBot: false, status: 'online', rolesJson: ['Server Owner', 'Security Admin'], lastActionReason: '' },
        { guildId, discordId: '204857192837465120', username: 'elena_vance', displayName: 'Elena Vance', isBot: false, status: 'online', rolesJson: ['Co-Owner'], lastActionReason: '' },
        { guildId, discordId: '309482716253441092', username: 'marcus_sec', displayName: 'Marcus Chen', isBot: false, status: 'online', rolesJson: ['Security Admin'], lastActionReason: '' },
        { guildId, discordId: '412938475610293847', username: 'priya_mod', displayName: 'Priya Nair', isBot: false, status: 'active', rolesJson: ['Moderator', 'VIP Guardian'], lastActionReason: '' },
        { guildId, discordId: '528374619203847561', username: 'kai_dev', displayName: 'Kai Dev', isBot: false, status: 'active', rolesJson: ['Member'], lastActionReason: 'Warned for mention burst' },
        { guildId, discordId: '637482910293847562', username: 'nina_k', displayName: 'Nina K', isBot: false, status: 'online', rolesJson: ['VIP Guardian', 'Member'], lastActionReason: '' },
        { guildId, discordId: '104928174620192831', username: 'aonix_relay', displayName: 'AONIX Guard Relay', isBot: true, status: 'online', rolesJson: ['Verified Bot'], lastActionReason: '' },
        { guildId, discordId: '108844291044551290', username: 'statusbridge', displayName: 'StatusBridge Official', isBot: true, status: 'online', rolesJson: ['Verified Bot'], lastActionReason: '' },
        { guildId, discordId: '774820193847561029', username: 'vortex_promo', displayName: 'Vortex Promo', isBot: false, status: 'timed_out', rolesJson: ['Member'], lastActionReason: 'Link spam in #general (24h timeout)' },
        { guildId, discordId: '882910441928374650', username: 'ops_temp', displayName: 'ops_temp#0192', isBot: false, status: 'quarantined', rolesJson: ['Quarantine'], lastActionReason: 'INC-4082 multi-signal anti-nuke containment' },
        { guildId, discordId: '991234567890123456', username: 'nitro_drop_98', displayName: 'Nitro Drop Bot', isBot: false, status: 'banned', rolesJson: [], lastActionReason: 'Credential-harvest phishing links' },
      ];
      for (const m of seedMembers) {
        await db.insert(guildDirectoryMembers).values(m).onConflictDoNothing();
      }
      finalDirectoryMembers = await db
        .select()
        .from(guildDirectoryMembers)
        .where(eq(guildDirectoryMembers.guildId, guildId))
        .orderBy(desc(guildDirectoryMembers.joinedAt));
    }

    return {
      guild: guildRows[0],
      securityConfig: configRows[0]
        ? {
            ...configRows[0],
            extraOwners: Array.isArray(configRows[0].extraOwners) ? configRows[0].extraOwners : [],
            whitelistUsers: Array.isArray(configRows[0].whitelistUsers)
              ? configRows[0].whitelistUsers
              : [],
          }
        : null,
      incidents: incidentRows,
      cases: caseRows,
      auditLogs: logRows,
      music: musicRows[0] ?? null,
      modules: moduleRows,
      branding,
      subscription: subRows[0] ?? null,
      billingHistory: invoiceRows,
      whitelistBots: botRows,
      tickets: ticketRows,
      giveaways: giveawayRows,
      rolePowers: finalRolePowers,
      tempVc: finalTempVc,
      automationRules: automationRuleRows,
      directoryMembers: finalDirectoryMembers,
      serverRoles: finalServerRoles,
    };
  } catch (error) {
    handleDbError('getGuildSnapshot', error);
  }
}
