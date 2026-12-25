/**
 * AONIX CORE — Standalone Discord.js v14 Bot Runtime
 *
 * Requires separate installation inside /apps/bot (`discord.js@^14`) and
 * DISCORD_BOT_TOKEN in the runtime environment. Never hardcode tokens.
 *
 * Least-Privilege Intents:
 * - Guilds, GuildMembers, GuildMessages, MessageContent, GuildModeration, GuildVoiceStates
 */

import {
  evaluateThreatSignals,
  scanMessageForPhishing,
} from '../../../packages/security/src/engine.ts';
import { AONIX_DISCORD_LABELS } from '../../../packages/shared/src/plans.ts';

export interface BotGuildPolicy {
  guildId: string;
  requireMultiSignal: boolean;
  autoRollbackSafe: boolean;
  containmentAction: string;
  whitelistedBotIds: Set<string>;
  joinVelocityLimit: number;
  joinWindowSec: number;
  embedColorHex: string;
}

const joinTimestampsByGuild = new Map<string, number[]>();
const actionWindowsByActor = new Map<string, string[]>();

export function recordGuildJoinAndCheckRaid(
  policy: BotGuildPolicy,
  accountAgeDays: number,
  nowMs = Date.now(),
) {
  const list = (joinTimestampsByGuild.get(policy.guildId) ?? []).filter(
    (t) => nowMs - t < policy.joinWindowSec * 1000,
  );
  list.push(nowMs);
  joinTimestampsByGuild.set(policy.guildId, list);

  const signals: string[] = [];
  if (list.length >= policy.joinVelocityLimit) {
    signals.push(`${list.length} joins within ${policy.joinWindowSec}s`);
  }
  if (accountAgeDays < 7) {
    signals.push(`account age ${accountAgeDays}d below minimum threshold`);
  }

  if (signals.length === 0) return null;
  return evaluateThreatSignals(
    {
      type: 'anti_raid',
      actorTag: 'join_burst',
      signals,
      targetSummary: `guild ${policy.guildId}`,
    },
    policy,
  );
}

export function evaluateActorAuditBurst(
  policy: BotGuildPolicy,
  actorId: string,
  signal: string,
) {
  const key = `${policy.guildId}:${actorId}`;
  const current = [...(actionWindowsByActor.get(key) ?? []).slice(-9), signal];
  actionWindowsByActor.set(key, current);

  return evaluateThreatSignals(
    {
      type: 'anti_nuke',
      actorTag: actorId,
      signals: current,
      targetSummary: `guild ${policy.guildId}`,
    },
    policy,
  );
}

export function buildBrandedEmbedPayload(options: {
  guildName: string;
  title: string;
  description: string;
  labelKey: keyof typeof AONIX_DISCORD_LABELS;
  colorHex?: string;
  bannerUrl?: string;
}) {
  const prefix = AONIX_DISCORD_LABELS[options.labelKey];
  const colorInt = Number.parseInt((options.colorHex ?? '#2563EB').replace('#', ''), 16);

  return {
    title: `${prefix} ${options.title}`,
    description: options.description,
    color: Number.isFinite(colorInt) ? colorInt : 0x2563eb,
    footer: { text: `Protected by AONIX CORE · ${options.guildName}` },
    timestamp: new Date().toISOString(),
    ...(options.bannerUrl ? { image: { url: options.bannerUrl } } : {}),
  };
}

export function inspectIncomingMessage(content: string) {
  return scanMessageForPhishing(content);
}

export const SLASH_COMMAND_DEFINITIONS = [
  { name: 'antinuke', description: 'Configure anti-nuke thresholds, scan posture, and containment' },
  { name: 'nightmode', description: 'Toggle off-hours admin permission shield for your server' },
  { name: 'autologs', description: 'One-click setup for all 6 webhook-backed audit log channels' },
  { name: 'extraowner', description: 'Manage trusted co-owners exempt from anti-nuke actions' },
  { name: 'whitelist', description: 'Exempt a verified user or bot from specific anti-nuke events' },
  { name: 'automod', description: 'Configure anti-spam, mention caps, and phishing heuristics' },
  { name: 'autorole', description: 'Assign separate automatic roles for humans and bots on join' },
  { name: 'autonick', description: 'Apply automatic nickname prefix templates for new members' },
  { name: 'autoresponder', description: 'Create keyword-triggered automated messages and reactions' },
  { name: 'customrole', description: 'Manage personal claimable custom roles and colors' },
  { name: 'tempvc', description: 'Configure Join-to-Create temporary voice rooms and buttons' },
  { name: 'giveaway', description: 'Start, manage, and draw server giveaways' },
  { name: 'purge', description: 'Bulk delete recent messages with audit trail evidence' },
  { name: 'lock', description: 'Lock or unlock a channel during raids or incidents' },
  { name: 'hide', description: 'Hide sensitive channels from @everyone instantly' },
  { name: 'security', description: 'Inspect guild security score and active containment status' },
  { name: 'lockdown', description: 'Enable or lift emergency server lockdown (Admin only)' },
  { name: 'case', description: 'Create or inspect a structured moderation case' },
  { name: 'music', description: 'Manage authorized voice playback queue' },
  { name: 'ticket', description: 'Open or update a private support ticket thread' },
];

