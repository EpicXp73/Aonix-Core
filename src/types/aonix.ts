import type { PlanTier } from '../../packages/shared/src/plans.ts';

export interface GuildSummary {
  guildId: string;
  name: string;
  description: string;
  memberCount: number;
  onlineCount: number;
  iconInitials: string;
  logoUrl: string;
  bannerUrl: string;
  accentColor: string;
  iconTheme: string;
  plan: PlanTier;
  planStatus: string;
  lockdownActive: boolean;
  verificationLevel: string;
  securityScore: number;
  role?: string;
}

export interface SecurityConfig {
  guildId: string;
  antiNukeEnabled: boolean;
  channelDeleteLimit: number;
  channelCreateLimit: number;
  roleDeleteLimit: number;
  roleModifyLimit: number;
  massBanLimit: number;
  massKickLimit: number;
  webhookAbuseLimit: number;
  dangerousPermGuard: boolean;
  containmentAction: string;
  antiNukeWindowSec: number;
  requireMultiSignal: boolean;
  autoRollbackSafe: boolean;
  antiRaidEnabled: boolean;
  joinVelocityLimit: number;
  joinWindowSec: number;
  minAccountAgeDays: number;
  autoLockdownEnabled: boolean;
  autoVerificationMode: string;
  raidRestrictionMinutes: number;
  antiBotEnabled: boolean;
  requireBotVerification: boolean;
  unauthorizedBotAction: string;
  antiPhishingEnabled: boolean;
  blockMaliciousLinks: boolean;
  blockSuspiciousAttachments: boolean;
  scamHeuristicLevel: string;
  blockedDomains: string[];
  allowedDomains: string[];
  antiSpamEnabled: boolean;
  messageRateLimit: number;
  mentionSpamLimit: number;
  emojiSpamLimit: number;
  duplicateWindowSec: number;
  floodProtection: boolean;
  spamPunishment: string;
  vanityGuardEnabled?: boolean;
  webhookKillSwitch?: boolean;
  roleHierarchyGuard?: boolean;
  auditAutoSync?: boolean;
  nightmodeEnabled?: boolean;
  nightmodeStartHour?: number;
  nightmodeEndHour?: number;
  nightmodeRestrictPerms?: boolean;
  extraOwners?: ExtraOwnerEntry[];
  whitelistUsers?: WhitelistUserEntry[];
}

export interface ExtraOwnerEntry {
  userId: string;
  tag: string;
  addedBy: string;
  addedAt: string;
}

export interface WhitelistUserEntry {
  userId: string;
  tag: string;
  exemptEvents: string[];
  addedAt: string;
}

export interface AutomationRuleItem {
  id: number;
  guildId: string;
  ruleType: 'autoresponder' | 'autoreact' | 'custom_role';
  triggerText: string;
  responseText: string;
  colorHex: string;
  enabled: boolean;
  createdAt: string;
}

export interface SecurityScanCheck {
  key: string;
  label: string;
  category: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
  fixable: boolean;
}

export interface SecurityScanResult {
  score: number;
  passed: number;
  warnings: number;
  critical: number;
  fixableCount: number;
  scannedAt: string;
  checks: SecurityScanCheck[];
}

export interface SecurityIncident {
  id: number;
  guildId: string;
  incidentCode: string;
  type: string;
  severity: string;
  status: string;
  title: string;
  summary: string;
  actorTag: string;
  signalCount: number;
  evidenceJson: Record<string, unknown>;
  rollbackAvailable: boolean;
  resolvedBy: string | null;
  createdAt: string;
}

export interface ModerationCase {
  id: number;
  guildId: string;
  caseNumber: number;
  action: string;
  targetUser: string;
  targetId: string;
  moderator: string;
  reason: string;
  evidence: string;
  duration: string;
  appealStatus: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  guildId: string;
  category: string;
  actor: string;
  action: string;
  details: string;
  severity: string;
  createdAt: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  elapsedSec?: number;
  source: string;
  requestedBy: string;
}

export interface MusicState {
  guildId: string;
  currentTrack: MusicTrack | null;
  queueJson: MusicTrack[];
  volume: number;
  loopMode: 'off' | 'track' | 'queue';
  shuffle: boolean;
  autoplay: boolean;
  paused: boolean;
  voiceChannel: string;
}

export interface GuildModuleState {
  id: number;
  guildId: string;
  moduleKey: string;
  enabled: boolean;
  configJson: Record<string, unknown>;
  updatedAt: string;
}

export interface AuditChannelConfig {
  key: string;
  label: string;
  channelName: string;
  enabled: boolean;
  retentionDays: number;
}

export interface ButtonStyleConfig {
  label: string;
  icon: string;
  colorHex: string;
  style: 'solid' | 'outline' | 'glass';
}

export interface CustomBranding {
  guildId: string;
  embedTitlePrefix: string;
  embedFooter: string;
  embedColorHex: string;
  dashboardTheme: string;
  iconStyle: 'geometric' | 'outlined' | 'solid';
  fallbackMode: 'label-prefix' | 'plain-header' | 'asset-embed';
  serverLogoUrl: string;
  bannerUrl: string;
  buttonConfigs?: Record<string, ButtonStyleConfig>;
  auditChannels?: AuditChannelConfig[];
}

export interface RolePowerItem {
  id: number;
  guildId: string;
  roleName: string;
  roleColor: string;
  roleTier: string;
  priority: number;
  canManageChannels: boolean;
  canManageRoles: boolean;
  canBanMembers: boolean;
  canKickMembers: boolean;
  canManageWebhooks: boolean;
  canBypassAntiSpam: boolean;
  canBypassAntiLink: boolean;
  canUseTempVcAdmin: boolean;
  canTriggerLockdown: boolean;
  canViewAuditLogs: boolean;
  canManageMusic: boolean;
  canCustomizeBot: boolean;
  maxActionsPerMin: number;
}

export interface TempVcControlButton {
  key: string;
  label: string;
  icon: string;
  enabled: boolean;
}

export interface TempVcRoom {
  id: string;
  name: string;
  ownerTag: string;
  userCount: number;
  userLimit: number;
  bitrateKbps: number;
  privacy: 'open' | 'locked' | 'hidden';
  createdAt: string;
}

export interface TempVcConfig {
  guildId: string;
  enabled: boolean;
  categoryName: string;
  hubChannelName: string;
  namingTemplate: string;
  defaultUserLimit: number;
  bitrateKbps: number;
  defaultPrivacy: 'open' | 'locked' | 'hidden';
  autoDeleteDelaySec: number;
  controlButtonsJson: TempVcControlButton[];
  activeRoomsJson: TempVcRoom[];
}

export interface SubscriptionInfo {
  guildId: string;
  plan: PlanTier;
  status: string;
  billingCycle: 'monthly' | 'annual';
  amountCents: number;
  currency: string;
  licenseKeyFingerprint: string;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
}

export interface InvoiceRecord {
  id: number;
  guildId: string;
  invoiceNumber: string;
  plan: string;
  amountCents: number;
  status: string;
  issuedAt: string;
}

export interface WhitelistBot {
  id: number;
  guildId: string;
  botId: string;
  botName: string;
  verifiedBy: string;
  permissionsSummary: string;
  addedAt: string;
}

export interface TicketItem {
  id: number;
  guildId: string;
  ticketNumber: number;
  author: string;
  category: string;
  subject: string;
  status: string;
  createdAt: string;
}

export interface GiveawayItem {
  id: number;
  guildId: string;
  title: string;
  prize: string;
  winnersCount: number;
  participantsCount: number;
  status: string;
  endsAt: string;
}

export interface DirectoryMemberItem {
  id: number;
  guildId: string;
  discordId: string;
  username: string;
  displayName: string;
  isBot: boolean;
  status: 'active' | 'online' | 'banned' | 'kicked' | 'timed_out' | 'quarantined' | string;
  rolesJson: string[];
  lastActionReason: string;
  joinedAt: string;
}

export interface ServerRoleItem {
  id: number;
  guildId: string;
  roleName: string;
  colorHex: string;
  position: number;
  isAutoHuman: boolean;
  isAutoBot: boolean;
  isStaff: boolean;
  memberCount: number;
  permissionsSummary: string;
  createdAt: string;
}

export interface GuildSnapshot {
  guild: GuildSummary;
  securityConfig: SecurityConfig;
  incidents: SecurityIncident[];
  cases: ModerationCase[];
  auditLogs: AuditLogEntry[];
  music: MusicState;
  modules: GuildModuleState[];
  branding: CustomBranding;
  subscription: SubscriptionInfo;
  billingHistory: InvoiceRecord[];
  whitelistBots: WhitelistBot[];
  tickets: TicketItem[];
  giveaways: GiveawayItem[];
  rolePowers: RolePowerItem[];
  tempVc: TempVcConfig | null;
  automationRules: AutomationRuleItem[];
  directoryMembers: DirectoryMemberItem[];
  serverRoles: ServerRoleItem[];
}

export type PublicPage = 'landing' | 'features' | 'pricing' | 'icons' | 'docs' | 'status' | 'login';

export type DashboardSection =
  | 'overview'
  | 'members'
  | 'server-roles'
  | 'one-click-setup'
  | 'security-center'
  | 'server-scan'
  | 'nightmode'
  | 'extra-owners'
  | 'anti-nuke'
  | 'anti-raid'
  | 'anti-spam'
  | 'anti-phishing'
  | 'role-powers'
  | 'temp-vc'
  | 'moderation'
  | 'auto-mod'
  | 'music'
  | 'welcome'
  | 'auto-role'
  | 'auto-responder'
  | 'custom-roles'
  | 'reaction-roles'
  | 'tickets'
  | 'giveaways'
  | 'leveling'
  | 'economy'
  | 'logging'
  | 'commands'
  | 'branding'
  | 'button-studio'
  | 'premium'
  | 'integrations'
  | 'bot-settings'
  | 'audit-history';
