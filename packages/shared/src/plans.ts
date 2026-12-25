export type PlanTier = 'FREE' | 'PRO' | 'PREMIUM' | 'ULTIMATE';

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  audience: string;
  monthlyPriceCents: number;
  annualPriceCents: number;
  maxAdmins: number;
  auditRetentionDays: number;
  maxWhitelistedBots: number;
  maxCustomCommands: number;
  features: string[];
  entitlements: {
    advancedAntiSpam: boolean;
    advancedAutoMod: boolean;
    advancedAntiNuke: boolean;
    advancedAntiRaid: boolean;
    customBranding: boolean;
    incidentReports: boolean;
    extendedIntegrations: boolean;
    securityAnalytics: boolean;
    multiAdminRbac: boolean;
    prioritySupport: boolean;
  };
}

export const PLAN_ORDER: PlanTier[] = ['FREE', 'PRO', 'PREMIUM', 'ULTIMATE'];

export const PLANS: Record<PlanTier, PlanDefinition> = {
  FREE: {
    id: 'FREE',
    name: 'Free',
    audience: 'For small communities getting started',
    monthlyPriceCents: 0,
    annualPriceCents: 0,
    maxAdmins: 1,
    auditRetentionDays: 7,
    maxWhitelistedBots: 3,
    maxCustomCommands: 5,
    features: [
      'Basic moderation actions & case log',
      'Standard event logging (7-day retention)',
      'Core anti-phishing & link filtering',
      'Welcome & goodbye announcements',
      'Standard AONIX label-prefix icon layout',
    ],
    entitlements: {
      advancedAntiSpam: false,
      advancedAutoMod: false,
      advancedAntiNuke: false,
      advancedAntiRaid: false,
      customBranding: false,
      incidentReports: false,
      extendedIntegrations: false,
      securityAnalytics: false,
      multiAdminRbac: false,
      prioritySupport: false,
    },
  },
  PRO: {
    id: 'PRO',
    name: 'Pro',
    audience: 'For active servers with growing staff',
    monthlyPriceCents: 1200,
    annualPriceCents: 11520,
    maxAdmins: 3,
    auditRetentionDays: 30,
    maxWhitelistedBots: 10,
    maxCustomCommands: 25,
    features: [
      'Advanced Anti-Spam & duplicate detection',
      'Automated Auto-Moderation rule engine',
      '30-day searchable audit log retention',
      'Enhanced embed & theme customization',
      'Moderation appeal workflow & evidence logs',
    ],
    entitlements: {
      advancedAntiSpam: true,
      advancedAutoMod: true,
      advancedAntiNuke: false,
      advancedAntiRaid: false,
      customBranding: false,
      incidentReports: false,
      extendedIntegrations: false,
      securityAnalytics: true,
      multiAdminRbac: false,
      prioritySupport: false,
    },
  },
  PREMIUM: {
    id: 'PREMIUM',
    name: 'Premium',
    audience: 'For high-value servers requiring active defense',
    monthlyPriceCents: 2900,
    annualPriceCents: 27840,
    maxAdmins: 8,
    auditRetentionDays: 90,
    maxWhitelistedBots: 25,
    maxCustomCommands: 100,
    features: [
      'Multi-signal Anti-Nuke & safe rollback',
      'Anti-Raid velocity control & auto-lockdown',
      'Full per-guild custom branding & SVG themes',
      'Evidence-backed incident reports',
      'Extended webhook & external integrations',
    ],
    entitlements: {
      advancedAntiSpam: true,
      advancedAutoMod: true,
      advancedAntiNuke: true,
      advancedAntiRaid: true,
      customBranding: true,
      incidentReports: true,
      extendedIntegrations: true,
      securityAnalytics: true,
      multiAdminRbac: false,
      prioritySupport: false,
    },
  },
  ULTIMATE: {
    id: 'ULTIMATE',
    name: 'Ultimate',
    audience: 'For networks & enterprise Discord operations',
    monthlyPriceCents: 6900,
    annualPriceCents: 66240,
    maxAdmins: 25,
    auditRetentionDays: 365,
    maxWhitelistedBots: 100,
    maxCustomCommands: 500,
    features: [
      'Every protection, moderation & utility module',
      'Role-based multi-administrator dashboard access',
      '365-day immutable audit archive & export',
      'Deep security analytics & threat scoring',
      'Dedicated priority incident response support',
    ],
    entitlements: {
      advancedAntiSpam: true,
      advancedAutoMod: true,
      advancedAntiNuke: true,
      advancedAntiRaid: true,
      customBranding: true,
      incidentReports: true,
      extendedIntegrations: true,
      securityAnalytics: true,
      multiAdminRbac: true,
      prioritySupport: true,
    },
  },
};

export function hasEntitlement(
  plan: PlanTier,
  key: keyof PlanDefinition['entitlements'],
): boolean {
  const def = PLANS[plan] ?? PLANS.FREE;
  return Boolean(def.entitlements[key]);
}

export const MODULE_CATALOG = [
  { key: 'autoMod', name: 'Auto Moderation', category: 'Security', description: 'Automated content filtering, link policies, and escalation rules.' },
  { key: 'welcome', name: 'Welcome & Goodbye', category: 'Engagement', description: 'Branded join/leave embeds using custom AONIX graphical assets.' },
  { key: 'autoRole', name: 'Auto Role', category: 'Onboarding', description: 'Assign verified member or bot roles automatically upon entry.' },
  { key: 'reactionRoles', name: 'Reaction & Self Roles', category: 'Onboarding', description: 'Button-driven role selectors with conflict and cap controls.' },
  { key: 'tickets', name: 'Tickets', category: 'Operations', description: 'Private support threads with transcripts, categories, and SLA tags.' },
  { key: 'giveaways', name: 'Giveaways', category: 'Engagement', description: 'Fair draw scheduling with role requirements and audit proof.' },
  { key: 'leveling', name: 'Leveling & XP', category: 'Engagement', description: 'Message and voice XP curves with anti-farm cooldowns.' },
  { key: 'economy', name: 'Economy', category: 'Engagement', description: 'Per-guild virtual ledger with daily rewards and role shops.' },
  { key: 'logging', name: 'Logging', category: 'Security', description: 'Structured audit streams across messages, roles, channels, and voice.' },
  { key: 'suggestions', name: 'Suggestions', category: 'Community', description: 'Upvotable feedback queues with staff review statuses.' },
  { key: 'starboard', name: 'Starboard', category: 'Community', description: 'Curated community highlight channel with threshold settings.' },
  { key: 'customCommands', name: 'Custom Commands', category: 'Automation', description: 'Sandboxed response triggers with role-level access controls.' },
  { key: 'autoResponder', name: 'Auto Responder', category: 'Automation', description: 'Keyword match replies with cooldown and channel scoping.' },
  { key: 'inviteTracking', name: 'Invite Tracking', category: 'Analytics', description: 'Attribution logs tracking join sources and suspicious invite spikes.' },
  { key: 'tempVoice', name: 'Temporary Voice', category: 'Voice', description: 'On-demand voice rooms that auto-clean after members depart.' },
  { key: 'birthdays', name: 'Birthdays', category: 'Community', description: 'Optional opt-in member birthday announcements.' },
  { key: 'polls', name: 'Polls', category: 'Community', description: 'Timed native polls with weighted role options and exportable tallies.' },
  { key: 'reminders', name: 'Reminders', category: 'Utilities', description: 'Scheduled personal and channel reminders with timezone support.' },
  { key: 'scheduledMessages', name: 'Scheduled Messages', category: 'Automation', description: 'Recurring announcements and operational check-in broadcasts.' },
  { key: 'translation', name: 'Translation', category: 'Utilities', description: 'On-demand message translation for multilingual communities.' },
  { key: 'backups', name: 'Server Backups', category: 'Recovery', description: 'Metadata snapshots of roles, channels, and permission overwrites.' },
  { key: 'embedBuilder', name: 'Embed Builder', category: 'Branding', description: 'Visual composer for branded Discord embeds with SVG icon layouts.' },
  { key: 'announcements', name: 'Announcements', category: 'Operations', description: 'Cross-channel publish queues with preview approval.' },
  { key: 'integrations', name: 'Integrations', category: 'Platform', description: 'Signed outbound webhooks, SIEM exports, and external alert sinks.' },
  { key: 'botSettings', name: 'Bot Settings', category: 'Platform', description: 'Command prefix, locale, permission floor, and least-privilege profile.' },
] as const;

export const AONIX_DISCORD_LABELS = {
  shield: '[SHIELD]',
  lock: '[LOCK]',
  alert: '[ALERT]',
  mod: '[MOD]',
  music: '[AUDIO]',
  verified: '[VERIFIED]',
  quarantine: '[QUARANTINE]',
  rollback: '[ROLLBACK]',
  ticket: '[TICKET]',
  premium: '[PREMIUM]',
} as const;

export const AONIX_BOT_LOGO_URL =
  'https://cdn.discordapp.com/icons/1519343330196979968/1a58010ec6e8693503b4763912d5dfea.webp?size=3072';

export interface CustomButtonConfig {
  label: string;
  icon: string;
  colorHex: string;
  style: 'solid' | 'outline' | 'glass';
}

export const DEFAULT_BUTTON_CONFIGS: Record<string, CustomButtonConfig> = {
  oneClickSetup: {
    label: '1-Click Full Setup',
    icon: 'one-click',
    colorHex: '#DC2626',
    style: 'solid',
  },
  lockdown: {
    label: 'Panic Lockdown',
    icon: 'lockdown',
    colorHex: '#991B1B',
    style: 'solid',
  },
  auditSetup: {
    label: '1-Click Audit Logs',
    icon: 'audit-bolt',
    colorHex: '#EF4444',
    style: 'outline',
  },
  saveSecurity: {
    label: 'Apply Defense',
    icon: 'anti-nuke',
    colorHex: '#DC2626',
    style: 'solid',
  },
  customize: {
    label: 'Customize',
    icon: 'customize',
    colorHex: '#FFFFFF',
    style: 'outline',
  },
  tempVcCreate: {
    label: 'Spawn Voice Room',
    icon: 'temp-vc',
    colorHex: '#DC2626',
    style: 'solid',
  },
  rolePowerSave: {
    label: 'Save Role Power',
    icon: 'role-power',
    colorHex: '#EF4444',
    style: 'solid',
  },
  backupNow: {
    label: 'Snapshot Backup',
    icon: 'rollback',
    colorHex: '#EF4444',
    style: 'glass',
  },
};

export const DEFAULT_AUDIT_CHANNELS = [
  { key: 'nuke', label: 'Anti-Nuke & Emergency', channelName: '#aonix-nuke-logs', enabled: true, retentionDays: 90 },
  { key: 'mod', label: 'Moderation & Cases', channelName: '#aonix-mod-logs', enabled: true, retentionDays: 90 },
  { key: 'raid', label: 'Anti-Raid & Joins', channelName: '#aonix-raid-logs', enabled: true, retentionDays: 30 },
  { key: 'role', label: 'Role & Permission Changes', channelName: '#aonix-role-logs', enabled: true, retentionDays: 60 },
  { key: 'voice', label: 'Temp VC & Audio Activity', channelName: '#aonix-voice-logs', enabled: true, retentionDays: 30 },
  { key: 'message', label: 'Messages, Links & Edits', channelName: '#aonix-message-logs', enabled: true, retentionDays: 30 },
];

export const DEFAULT_TEMP_VC_BUTTONS = [
  { key: 'lock', label: 'Lock Room', icon: 'lockdown', enabled: true },
  { key: 'unlock', label: 'Unlock', icon: 'shield', enabled: true },
  { key: 'hide', label: 'Hide', icon: 'quarantine', enabled: true },
  { key: 'rename', label: 'Rename', icon: 'customize', enabled: true },
  { key: 'limit', label: 'User Limit', icon: 'role-power', enabled: true },
  { key: 'kick', label: 'Kick User', icon: 'warn', enabled: true },
  { key: 'claim', label: 'Claim Host', icon: 'ultimate', enabled: true },
  { key: 'transfer', label: 'Transfer', icon: 'tenant', enabled: true },
];

export const DEFAULT_ROLE_POWER_PRESETS = [
  {
    roleName: 'Co-Owner',
    roleColor: '#EF4444',
    roleTier: 'executive',
    priority: 95,
    canManageChannels: true,
    canManageRoles: true,
    canBanMembers: true,
    canKickMembers: true,
    canManageWebhooks: false,
    canBypassAntiSpam: true,
    canBypassAntiLink: true,
    canUseTempVcAdmin: true,
    canTriggerLockdown: true,
    canViewAuditLogs: true,
    canManageMusic: true,
    canCustomizeBot: true,
    maxActionsPerMin: 12,
  },
  {
    roleName: 'Security Admin',
    roleColor: '#DC2626',
    roleTier: 'security',
    priority: 85,
    canManageChannels: true,
    canManageRoles: false,
    canBanMembers: true,
    canKickMembers: true,
    canManageWebhooks: false,
    canBypassAntiSpam: true,
    canBypassAntiLink: false,
    canUseTempVcAdmin: true,
    canTriggerLockdown: true,
    canViewAuditLogs: true,
    canManageMusic: true,
    canCustomizeBot: false,
    maxActionsPerMin: 8,
  },
  {
    roleName: 'Senior Moderator',
    roleColor: '#E4E4E7',
    roleTier: 'moderation',
    priority: 65,
    canManageChannels: false,
    canManageRoles: false,
    canBanMembers: false,
    canKickMembers: true,
    canManageWebhooks: false,
    canBypassAntiSpam: true,
    canBypassAntiLink: false,
    canUseTempVcAdmin: true,
    canTriggerLockdown: false,
    canViewAuditLogs: true,
    canManageMusic: true,
    canCustomizeBot: false,
    maxActionsPerMin: 5,
  },
  {
    roleName: 'Verified Member',
    roleColor: '#64748B',
    roleTier: 'member',
    priority: 10,
    canManageChannels: false,
    canManageRoles: false,
    canBanMembers: false,
    canKickMembers: false,
    canManageWebhooks: false,
    canBypassAntiSpam: false,
    canBypassAntiLink: false,
    canUseTempVcAdmin: false,
    canTriggerLockdown: false,
    canViewAuditLogs: false,
    canManageMusic: true,
    canCustomizeBot: false,
    maxActionsPerMin: 2,
  },
];

