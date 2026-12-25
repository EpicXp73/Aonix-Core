import assert from 'node:assert/strict';
import {
  calculateSecurityScore,
  decryptSensitiveValue,
  encryptSensitiveValue,
  evaluateThreatSignals,
  scanMessageForPhishing,
} from '../packages/security/src/engine.ts';
import { hasEntitlement } from '../packages/shared/src/plans.ts';

// 1. Multi-signal anti-nuke does NOT contain on a single unverified signal
const singleSignal = evaluateThreatSignals(
  {
    type: 'anti_nuke',
    actorTag: 'test_actor',
    signals: ['1 channel deleted'],
    targetSummary: 'channels',
  },
  {
    requireMultiSignal: true,
    autoRollbackSafe: true,
    containmentAction: 'quarantine',
  },
);
assert.equal(singleSignal.shouldContain, false);
assert.equal(singleSignal.status, 'monitoring');

// 2. Correlated multi-signal burst DOES contain with rollback available
const multiSignal = evaluateThreatSignals(
  {
    type: 'anti_nuke',
    actorTag: 'test_actor',
    signals: ['3 channels deleted', '2 webhooks created'],
    targetSummary: 'channels & webhooks',
  },
  {
    requireMultiSignal: true,
    autoRollbackSafe: true,
    containmentAction: 'quarantine',
  },
);
assert.equal(multiSignal.shouldContain, true);
assert.equal(multiSignal.status, 'contained');
assert.equal(multiSignal.rollbackAvailable, true);

// 3. Phishing detector flags known lures and ignores normal messages
assert.equal(scanMessageForPhishing('Claim free-nitro now!').flagged, true);
assert.equal(scanMessageForPhishing('Welcome to our weekly engineering sync.').flagged, false);

// 4. AES-256-GCM encryption round-trip
const cipher = encryptSensitiveValue('discord-webhook-secret-token');
assert.notEqual(cipher, 'discord-webhook-secret-token');
assert.equal(decryptSensitiveValue(cipher), 'discord-webhook-secret-token');

// 5. Entitlement checks enforce strict plan gates
assert.equal(hasEntitlement('FREE', 'advancedAntiNuke'), false);
assert.equal(hasEntitlement('PRO', 'advancedAntiSpam'), true);
assert.equal(hasEntitlement('PRO', 'advancedAntiNuke'), false);
assert.equal(hasEntitlement('PREMIUM', 'advancedAntiNuke'), true);
assert.equal(hasEntitlement('ULTIMATE', 'multiAdminRbac'), true);

// 6. Security score stays bounded 15..100
const score = calculateSecurityScore(
  {
    antiNukeEnabled: true,
    channelDeleteLimit: 2,
    roleDeleteLimit: 2,
    massBanLimit: 3,
    webhookAbuseLimit: 2,
    dangerousPermGuard: true,
    requireMultiSignal: true,
    autoRollbackSafe: true,
    antiRaidEnabled: true,
    joinVelocityLimit: 10,
    minAccountAgeDays: 7,
    autoLockdownEnabled: true,
    antiBotEnabled: true,
    requireBotVerification: true,
    antiPhishingEnabled: true,
    blockMaliciousLinks: true,
    blockSuspiciousAttachments: true,
    antiSpamEnabled: true,
    floodProtection: true,
  },
  0,
  false,
);
assert.ok(score >= 90 && score <= 100);

console.log('All AONIX CORE security engine tests passed.');
