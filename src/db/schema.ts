import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Operator'),
  role: text('role').notNull().default('admin'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const guilds = pgTable('guilds', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull().unique(),
  ownerUid: text('owner_uid').notNull(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  memberCount: integer('member_count').notNull().default(0),
  onlineCount: integer('online_count').notNull().default(0),
  iconInitials: text('icon_initials').notNull().default('AX'),
  logoUrl: text('logo_url').notNull().default(''),
  bannerUrl: text('banner_url').notNull().default('/src/assets/images/aonix_banner_obsidian_1798179108042.jpg'),
  accentColor: text('accent_color').notNull().default('#2563EB'),
  iconTheme: text('icon_theme').notNull().default('obsidian'),
  plan: text('plan').notNull().default('FREE'),
  planStatus: text('plan_status').notNull().default('active'),
  lockdownActive: boolean('lockdown_active').notNull().default(false),
  verificationLevel: text('verification_level').notNull().default('medium'),
  securityScore: integer('security_score').notNull().default(84),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const guildMembers = pgTable(
  'guild_members',
  {
    id: serial('id').primaryKey(),
    guildId: text('guild_id').notNull(),
    userUid: text('user_uid').notNull(),
    email: text('email').notNull(),
    role: text('role').notNull().default('moderator'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('guild_members_guild_user_idx').on(table.guildId, table.userUid)],
);

export const securityConfigs = pgTable('security_configs', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull().unique(),
  antiNukeEnabled: boolean('anti_nuke_enabled').notNull().default(true),
  channelDeleteLimit: integer('channel_delete_limit').notNull().default(3),
  channelCreateLimit: integer('channel_create_limit').notNull().default(5),
  roleDeleteLimit: integer('role_delete_limit').notNull().default(2),
  roleModifyLimit: integer('role_modify_limit').notNull().default(4),
  massBanLimit: integer('mass_ban_limit').notNull().default(4),
  massKickLimit: integer('mass_kick_limit').notNull().default(5),
  webhookAbuseLimit: integer('webhook_abuse_limit').notNull().default(3),
  dangerousPermGuard: boolean('dangerous_perm_guard').notNull().default(true),
  containmentAction: text('containment_action').notNull().default('quarantine'),
  antiNukeWindowSec: integer('anti_nuke_window_sec').notNull().default(60),
  requireMultiSignal: boolean('require_multi_signal').notNull().default(true),
  autoRollbackSafe: boolean('auto_rollback_safe').notNull().default(true),

  antiRaidEnabled: boolean('anti_raid_enabled').notNull().default(true),
  joinVelocityLimit: integer('join_velocity_limit').notNull().default(12),
  joinWindowSec: integer('join_window_sec').notNull().default(15),
  minAccountAgeDays: integer('min_account_age_days').notNull().default(7),
  autoLockdownEnabled: boolean('auto_lockdown_enabled').notNull().default(true),
  autoVerificationMode: text('auto_verification_mode').notNull().default('high'),
  raidRestrictionMinutes: integer('raid_restriction_minutes').notNull().default(30),

  antiBotEnabled: boolean('anti_bot_enabled').notNull().default(true),
  requireBotVerification: boolean('require_bot_verification').notNull().default(true),
  unauthorizedBotAction: text('unauthorized_bot_action').notNull().default('quarantine'),

  antiPhishingEnabled: boolean('anti_phishing_enabled').notNull().default(true),
  blockMaliciousLinks: boolean('block_malicious_links').notNull().default(true),
  blockSuspiciousAttachments: boolean('block_suspicious_attachments').notNull().default(true),
  scamHeuristicLevel: text('scam_heuristic_level').notNull().default('strict'),
  blockedDomains: jsonb('blocked_domains').$type<string[]>().notNull().default([]),
  allowedDomains: jsonb('allowed_domains').$type<string[]>().notNull().default([]),

  antiSpamEnabled: boolean('anti_spam_enabled').notNull().default(true),
  messageRateLimit: integer('message_rate_limit').notNull().default(6),
  mentionSpamLimit: integer('mention_spam_limit').notNull().default(5),
  emojiSpamLimit: integer('emoji_spam_limit').notNull().default(10),
  duplicateWindowSec: integer('duplicate_window_sec').notNull().default(20),
  floodProtection: boolean('flood_protection').notNull().default(true),
  spamPunishment: text('spam_punishment').notNull().default('timeout'),
  vanityGuardEnabled: boolean('vanity_guard_enabled').notNull().default(true),
  webhookKillSwitch: boolean('webhook_kill_switch').notNull().default(true),
  roleHierarchyGuard: boolean('role_hierarchy_guard').notNull().default(true),
  auditAutoSync: boolean('audit_auto_sync').notNull().default(true),
  nightmodeEnabled: boolean('nightmode_enabled').notNull().default(false),
  nightmodeStartHour: integer('nightmode_start_hour').notNull().default(0),
  nightmodeEndHour: integer('nightmode_end_hour').notNull().default(7),
  nightmodeRestrictPerms: boolean('nightmode_restrict_perms').notNull().default(true),
  extraOwners: jsonb('extra_owners')
    .$type<Array<{ userId: string; tag: string; addedBy: string; addedAt: string }>>()
    .notNull()
    .default([]),
  whitelistUsers: jsonb('whitelist_users')
    .$type<Array<{ userId: string; tag: string; exemptEvents: string[]; addedAt: string }>>()
    .notNull()
    .default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const whitelistBots = pgTable(
  'whitelist_bots',
  {
    id: serial('id').primaryKey(),
    guildId: text('guild_id').notNull(),
    botId: text('bot_id').notNull(),
    botName: text('bot_name').notNull(),
    verifiedBy: text('verified_by').notNull(),
    permissionsSummary: text('permissions_summary').notNull().default('Read Messages, Send Embeds'),
    addedAt: timestamp('added_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('whitelist_bots_guild_bot_idx').on(table.guildId, table.botId)],
);

export const securityIncidents = pgTable('security_incidents', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull(),
  incidentCode: text('incident_code').notNull(),
  type: text('type').notNull(),
  severity: text('severity').notNull(),
  status: text('status').notNull().default('contained'),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  actorTag: text('actor_tag').notNull().default('Unknown'),
  signalCount: integer('signal_count').notNull().default(2),
  evidenceJson: jsonb('evidence_json').$type<Record<string, unknown>>().notNull().default({}),
  rollbackAvailable: boolean('rollback_available').notNull().default(false),
  resolvedBy: text('resolved_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const moderationCases = pgTable('moderation_cases', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull(),
  caseNumber: integer('case_number').notNull(),
  action: text('action').notNull(),
  targetUser: text('target_user').notNull(),
  targetId: text('target_id').notNull(),
  moderator: text('moderator').notNull(),
  reason: text('reason').notNull(),
  evidence: text('evidence').notNull().default(''),
  duration: text('duration').notNull().default('Permanent'),
  appealStatus: text('appeal_status').notNull().default('none'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull(),
  category: text('category').notNull(),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  details: text('details').notNull(),
  severity: text('severity').notNull().default('info'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const musicStates = pgTable('music_states', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull().unique(),
  currentTrack: jsonb('current_track').$type<{
    id: string;
    title: string;
    artist: string;
    durationSec: number;
    elapsedSec: number;
    source: string;
    requestedBy: string;
  } | null>().default(null),
  queueJson: jsonb('queue_json').$type<Array<{
    id: string;
    title: string;
    artist: string;
    durationSec: number;
    source: string;
    requestedBy: string;
  }>>().notNull().default([]),
  volume: integer('volume').notNull().default(70),
  loopMode: text('loop_mode').notNull().default('off'),
  shuffle: boolean('shuffle').notNull().default(false),
  autoplay: boolean('autoplay').notNull().default(true),
  paused: boolean('paused').notNull().default(false),
  voiceChannel: text('voice_channel').notNull().default('Stage Audio'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const guildModules = pgTable(
  'guild_modules',
  {
    id: serial('id').primaryKey(),
    guildId: text('guild_id').notNull(),
    moduleKey: text('module_key').notNull(),
    enabled: boolean('enabled').notNull().default(false),
    configJson: jsonb('config_json').$type<Record<string, unknown>>().notNull().default({}),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('guild_modules_guild_key_idx').on(table.guildId, table.moduleKey)],
);

export const customBranding = pgTable('custom_branding', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull().unique(),
  embedTitlePrefix: text('embed_title_prefix').notNull().default('AONIX CORE'),
  embedFooter: text('embed_footer').notNull().default('Protected by AONIX CORE'),
  embedColorHex: text('embed_color_hex').notNull().default('#2563EB'),
  dashboardTheme: text('dashboard_theme').notNull().default('obsidian'),
  iconStyle: text('icon_style').notNull().default('geometric'),
  fallbackMode: text('fallback_mode').notNull().default('label-prefix'),
  serverLogoUrl: text('server_logo_url').notNull().default('https://cdn.discordapp.com/icons/1519343330196979968/1a58010ec6e8693503b4763912d5dfea.webp?size=3072'),
  bannerUrl: text('banner_url').notNull().default('/src/assets/images/aonix_banner_obsidian_1798179108042.jpg'),
  buttonConfigs: jsonb('button_configs')
    .$type<
      Record<
        string,
        { label: string; icon: string; colorHex: string; style: 'solid' | 'outline' | 'glass' }
      >
    >()
    .notNull()
    .default({}),
  auditChannels: jsonb('audit_channels')
    .$type<
      Array<{
        key: string;
        label: string;
        channelName: string;
        enabled: boolean;
        retentionDays: number;
      }>
    >()
    .notNull()
    .default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const subscriptions = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull().unique(),
  plan: text('plan').notNull().default('FREE'),
  status: text('status').notNull().default('active'),
  billingCycle: text('billing_cycle').notNull().default('monthly'),
  amountCents: integer('amount_cents').notNull().default(0),
  currency: text('currency').notNull().default('USD'),
  licenseKeyFingerprint: text('license_key_fingerprint').notNull().default(''),
  cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
  currentPeriodEnd: timestamp('current_period_end'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const billingHistory = pgTable('billing_history', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull(),
  invoiceNumber: text('invoice_number').notNull(),
  plan: text('plan').notNull(),
  amountCents: integer('amount_cents').notNull(),
  status: text('status').notNull().default('paid'),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
});

export const tickets = pgTable('tickets', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull(),
  ticketNumber: integer('ticket_number').notNull(),
  author: text('author').notNull(),
  category: text('category').notNull(),
  subject: text('subject').notNull(),
  status: text('status').notNull().default('open'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const giveaways = pgTable('giveaways', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull(),
  title: text('title').notNull(),
  prize: text('prize').notNull(),
  winnersCount: integer('winners_count').notNull().default(1),
  participantsCount: integer('participants_count').notNull().default(0),
  status: text('status').notNull().default('active'),
  endsAt: timestamp('ends_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const guildRolePowers = pgTable(
  'guild_role_powers',
  {
    id: serial('id').primaryKey(),
    guildId: text('guild_id').notNull(),
    roleName: text('role_name').notNull(),
    roleColor: text('role_color').notNull().default('#2563EB'),
    roleTier: text('role_tier').notNull().default('staff'),
    priority: integer('priority').notNull().default(50),
    canManageChannels: boolean('can_manage_channels').notNull().default(false),
    canManageRoles: boolean('can_manage_roles').notNull().default(false),
    canBanMembers: boolean('can_ban_members').notNull().default(false),
    canKickMembers: boolean('can_kick_members').notNull().default(false),
    canManageWebhooks: boolean('can_manage_webhooks').notNull().default(false),
    canBypassAntiSpam: boolean('can_bypass_anti_spam').notNull().default(false),
    canBypassAntiLink: boolean('can_bypass_anti_link').notNull().default(false),
    canUseTempVcAdmin: boolean('can_use_temp_vc_admin').notNull().default(false),
    canTriggerLockdown: boolean('can_trigger_lockdown').notNull().default(false),
    canViewAuditLogs: boolean('can_view_audit_logs').notNull().default(true),
    canManageMusic: boolean('can_manage_music').notNull().default(true),
    canCustomizeBot: boolean('can_customize_bot').notNull().default(false),
    maxActionsPerMin: integer('max_actions_per_min').notNull().default(5),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('guild_role_powers_guild_name_idx').on(table.guildId, table.roleName)],
);

export const tempVcConfigs = pgTable('temp_vc_configs', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull().unique(),
  enabled: boolean('enabled').notNull().default(true),
  categoryName: text('category_name').notNull().default('AONIX Voice Hubs'),
  hubChannelName: text('hub_channel_name').notNull().default('Join to Create'),
  namingTemplate: text('naming_template').notNull().default("{user}'s Room"),
  defaultUserLimit: integer('default_user_limit').notNull().default(6),
  bitrateKbps: integer('bitrate_kbps').notNull().default(96),
  defaultPrivacy: text('default_privacy').notNull().default('open'),
  autoDeleteDelaySec: integer('auto_delete_delay_sec').notNull().default(15),
  controlButtonsJson: jsonb('control_buttons_json')
    .$type<
      Array<{
        key: string;
        label: string;
        icon: string;
        enabled: boolean;
      }>
    >()
    .notNull()
    .default([]),
  activeRoomsJson: jsonb('active_rooms_json')
    .$type<
      Array<{
        id: string;
        name: string;
        ownerTag: string;
        userCount: number;
        userLimit: number;
        bitrateKbps: number;
        privacy: 'open' | 'locked' | 'hidden';
        createdAt: string;
      }>
    >()
    .notNull()
    .default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const guildAutomationRules = pgTable('guild_automation_rules', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull(),
  ruleType: text('rule_type').notNull(),
  triggerText: text('trigger_text').notNull(),
  responseText: text('response_text').notNull().default(''),
  colorHex: text('color_hex').notNull().default('#DC2626'),
  enabled: boolean('enabled').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const guildDirectoryMembers = pgTable(
  'guild_directory_members',
  {
    id: serial('id').primaryKey(),
    guildId: text('guild_id').notNull(),
    discordId: text('discord_id').notNull(),
    username: text('username').notNull(),
    displayName: text('display_name').notNull(),
    isBot: boolean('is_bot').notNull().default(false),
    status: text('status').notNull().default('active'),
    rolesJson: jsonb('roles_json').$type<string[]>().notNull().default([]),
    lastActionReason: text('last_action_reason').notNull().default(''),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('guild_dir_members_guild_discord_idx').on(table.guildId, table.discordId)],
);

export const guildServerRoles = pgTable(
  'guild_server_roles',
  {
    id: serial('id').primaryKey(),
    guildId: text('guild_id').notNull(),
    roleName: text('role_name').notNull(),
    colorHex: text('color_hex').notNull().default('#DC2626'),
    position: integer('position').notNull().default(10),
    isAutoHuman: boolean('is_auto_human').notNull().default(false),
    isAutoBot: boolean('is_auto_bot').notNull().default(false),
    isStaff: boolean('is_staff').notNull().default(false),
    memberCount: integer('member_count').notNull().default(0),
    permissionsSummary: text('permissions_summary').notNull().default('Read Messages, Send Messages'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('guild_server_roles_guild_name_idx').on(table.guildId, table.roleName)],
);


