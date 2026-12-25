import crypto from 'node:crypto';

const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);

function getEncryptionKey(): Buffer {
  const envKey = process.env['AONIX_ENCRYPTION_KEY'];
  if (envKey && envKey.length >= 16) {
    return crypto.createHash('sha256').update(envKey).digest();
  }
  return EPHEMERAL_FALLBACK_KEY;
}

export function encryptSensitiveValue(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('base64')}.${authTag.toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptSensitiveValue(payload: string): string {
  const parts = payload.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format.');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function verifyPaymentWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
): { valid: boolean; configured: boolean } {
  const secret = process.env['PAYMENT_WEBHOOK_SECRET'];
  if (!secret) {
    return { valid: false, configured: false };
  }
  if (!signatureHeader) {
    return { valid: false, configured: true };
  }
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const providedBuf = Buffer.from(signatureHeader, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return { valid: false, configured: true };
  }
  return {
    valid: crypto.timingSafeEqual(providedBuf, expectedBuf),
    configured: true,
  };
}

export function fingerprintLicenseKey(guildId: string, plan: string): string {
  return crypto
    .createHash('sha256')
    .update(`${guildId}:${plan}:${Date.now()}:${crypto.randomBytes(8).toString('hex')}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
}

export interface SecurityConfigSnapshot {
  antiNukeEnabled: boolean;
  channelDeleteLimit: number;
  roleDeleteLimit: number;
  massBanLimit: number;
  webhookAbuseLimit: number;
  dangerousPermGuard: boolean;
  requireMultiSignal: boolean;
  autoRollbackSafe: boolean;
  antiRaidEnabled: boolean;
  joinVelocityLimit: number;
  minAccountAgeDays: number;
  autoLockdownEnabled: boolean;
  antiBotEnabled: boolean;
  requireBotVerification: boolean;
  antiPhishingEnabled: boolean;
  blockMaliciousLinks: boolean;
  blockSuspiciousAttachments: boolean;
  antiSpamEnabled: boolean;
  floodProtection: boolean;
}

export function calculateSecurityScore(
  config: SecurityConfigSnapshot,
  openCriticalIncidents: number,
  lockdownActive: boolean,
): number {
  let score = 38;
  if (config.antiNukeEnabled) score += 14;
  if (config.dangerousPermGuard) score += 6;
  if (config.requireMultiSignal) score += 4;
  if (config.autoRollbackSafe) score += 3;
  if (config.antiRaidEnabled) score += 9;
  if (config.autoLockdownEnabled) score += 4;
  if (config.antiBotEnabled && config.requireBotVerification) score += 7;
  if (config.antiPhishingEnabled && config.blockMaliciousLinks) score += 8;
  if (config.blockSuspiciousAttachments) score += 2;
  if (config.antiSpamEnabled && config.floodProtection) score += 5;
  if (config.channelDeleteLimit <= 3) score += 2;
  if (config.minAccountAgeDays >= 7) score += 1;

  score -= openCriticalIncidents * 8;
  if (lockdownActive) {
    score = Math.min(score, 96);
  }
  return Math.max(15, Math.min(100, Math.round(score)));
}

export interface ThreatSignalInput {
  type: 'anti_nuke' | 'anti_raid' | 'anti_bot' | 'anti_phishing' | 'anti_spam';
  actorTag: string;
  signals: string[];
  targetSummary: string;
}

export interface ThreatEvaluationResult {
  shouldContain: boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'monitoring' | 'contained';
  title: string;
  summary: string;
  rollbackAvailable: boolean;
  evidence: Record<string, unknown>;
}

const KNOWN_SCAM_PATTERNS = [
  'free-nitro',
  'discord-airdrop',
  'steam-gift-claim',
  'wallet-verify',
  'discorcl.',
  'dlscord.',
];

export function scanMessageForPhishing(text: string): {
  flagged: boolean;
  matches: string[];
} {
  const lowered = text.toLowerCase();
  const matches = KNOWN_SCAM_PATTERNS.filter((pattern) => lowered.includes(pattern));
  return { flagged: matches.length > 0, matches };
}

export function evaluateThreatSignals(
  input: ThreatSignalInput,
  config: { requireMultiSignal: boolean; autoRollbackSafe: boolean; containmentAction: string },
): ThreatEvaluationResult {
  const signalCount = input.signals.length;
  const multiSignalSatisfied = !config.requireMultiSignal || signalCount >= 2;

  const metaByType: Record<
    ThreatSignalInput['type'],
    { title: string; severity: 'high' | 'critical'; rollback: boolean }
  > = {
    anti_nuke: {
      title: 'Correlated destructive channel & role burst',
      severity: 'critical',
      rollback: config.autoRollbackSafe,
    },
    anti_raid: {
      title: 'Elevated join velocity & newly created accounts',
      severity: 'high',
      rollback: false,
    },
    anti_bot: {
      title: 'Unverified bot addition attempt',
      severity: 'high',
      rollback: config.autoRollbackSafe,
    },
    anti_phishing: {
      title: 'Suspected phishing domain & credential lure',
      severity: 'high',
      rollback: false,
    },
    anti_spam: {
      title: 'Flood & repeated mention burst detected',
      severity: 'high',
      rollback: false,
    },
  };

  const meta = metaByType[input.type];
  const shouldContain = multiSignalSatisfied;

  return {
    shouldContain,
    severity: shouldContain ? meta.severity : 'medium',
    status: shouldContain ? 'contained' : 'monitoring',
    title: meta.title,
    summary: shouldContain
      ? `Verified ${signalCount} independent signals targeting ${input.targetSummary}. Applied ${config.containmentAction} under least-privilege rules.`
      : `Recorded ${signalCount} signal targeting ${input.targetSummary}. Awaiting corroborating signal before containment.`,
    rollbackAvailable: shouldContain && meta.rollback,
    evidence: {
      actor: input.actorTag,
      signals: input.signals,
      signalCount,
      policy: config.requireMultiSignal ? 'multi-signal-required' : 'single-signal',
      containmentAction: shouldContain ? config.containmentAction : 'observe-only',
      capturedAt: new Date().toISOString(),
    },
  };
}
