import React, { useState } from 'react';
import { Copy, Check, Plus, Trash2 } from 'lucide-react';
import { AonixIcon } from '../../../packages/icons/src/AonixIcons.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type {
  DashboardSection,
  GuildSnapshot,
  SecurityScanResult,
} from '../../types/aonix.ts';
import { AonixActionButton } from './AonixActionButton.tsx';

interface XieronSuitePanelProps {
  section: DashboardSection;
  snapshot: GuildSnapshot;
  busy: boolean;
  onToggleNightmode: (payload: {
    enabled: boolean;
    startHour: number;
    endHour: number;
    restrictPerms: boolean;
  }) => Promise<void>;
  onAddExtraOwner: (userId: string, tag: string) => Promise<void>;
  onRemoveExtraOwner: (userId: string) => Promise<void>;
  onAddWhitelistUser: (userId: string, tag: string, exemptEvents: string[]) => Promise<void>;
  onRemoveWhitelistUser: (userId: string) => Promise<void>;
  onRunOneClick: (profile: 'zero-nuke' | 'balanced' | 'creator-hub') => Promise<void>;
  onJump: (section: DashboardSection) => void;
}

const EXEMPT_EVENT_OPTIONS = [
  { key: 'channel_delete', label: 'Channel Delete' },
  { key: 'channel_create', label: 'Channel Create' },
  { key: 'role_delete', label: 'Role Delete' },
  { key: 'role_edit', label: 'Role Edit' },
  { key: 'mass_ban', label: 'Mass Ban' },
  { key: 'webhook_edit', label: 'Webhook Edit' },
  { key: 'bot_add', label: 'Bot Add' },
];

const SLASH_COMMANDS: Array<{
  cmd: string;
  category: 'Security' | 'Autologs' | 'Automation' | 'Moderation' | 'Voice';
  usage: string;
  description: string;
  permission: string;
}> = [
  { cmd: '/antinuke', category: 'Security', usage: '/antinuke mode:enable', description: 'Toggle zero-nuke defense engine and run a quick hardening check.', permission: 'Owner / Extra Owner' },
  { cmd: '/nightmode', category: 'Security', usage: '/nightmode state:on start:0 end:7', description: 'Restrict high-risk administrator permissions during offline hours.', permission: 'Owner' },
  { cmd: '/extraowner', category: 'Security', usage: '/extraowner add user:@id', description: 'Assign a trusted co-owner exempt from automated anti-nuke triggers.', permission: 'Server Owner' },
  { cmd: '/whitelist', category: 'Security', usage: '/whitelist add user:@id events:role_edit', description: 'Exempt a specific operator or bot from selected anti-nuke events.', permission: 'Owner / Extra Owner' },
  { cmd: '/autologs', category: 'Autologs', usage: '/autologs setup', description: 'Provision all 6 webhook-backed Discord audit log channels in one click.', permission: 'Administrator' },
  { cmd: '/automod', category: 'Security', usage: '/automod preset:strict', description: 'Enable anti-spam, mention caps, anti-phishing, and link heuristics.', permission: 'Manage Server' },
  { cmd: '/autorole', category: 'Automation', usage: '/autorole human:@Member bot:@Bot', description: 'Automatically assign distinct roles to joining humans and bots.', permission: 'Manage Roles' },
  { cmd: '/autonick', category: 'Automation', usage: '/autonick template:[MEM] {user}', description: 'Format member and bot nicknames automatically on server join.', permission: 'Manage Nicknames' },
  { cmd: '/autoresponder', category: 'Automation', usage: '/autoresponder add trigger:rules reply:...', description: 'Send branded keyword-triggered responses without Unicode emojis.', permission: 'Manage Server' },
  { cmd: '/autoreact', category: 'Automation', usage: '/autoreact add trigger:alert tag:[ALERT]', description: 'Attach custom rule-based reaction markers to matching messages.', permission: 'Manage Messages' },
  { cmd: '/customrole', category: 'Automation', usage: '/customrole setup name:VIP color:#EF4444', description: 'Create personal claimable roles for boosters and trusted members.', permission: 'Manage Roles' },
  { cmd: '/tempvc', category: 'Voice', usage: '/tempvc setup hub:"Join to Create"', description: 'Deploy Join-to-Create voice rooms with customizable owner buttons.', permission: 'Manage Channels' },
  { cmd: '/giveaway', category: 'Automation', usage: '/giveaway start prize:"Nitro" winners:2', description: 'Launch timed giveaways with fair entry verification.', permission: 'Manage Events' },
  { cmd: '/purge', category: 'Moderation', usage: '/purge amount:50', description: 'Bulk delete recent messages and capture case evidence automatically.', permission: 'Manage Messages' },
  { cmd: '/lock', category: 'Moderation', usage: '/lock channel:#general', description: 'Freeze @everyone send permissions during active raid alerts.', permission: 'Manage Channels' },
  { cmd: '/hide', category: 'Moderation', usage: '/hide channel:#staff-ops', description: 'Hide sensitive channels from public visibility immediately.', permission: 'Manage Channels' },
];

export function XieronSuitePanel({
  section,
  snapshot,
  busy,
  onToggleNightmode,
  onAddExtraOwner,
  onRemoveExtraOwner,
  onAddWhitelistUser,
  onRemoveWhitelistUser,
  onRunOneClick,
  onJump,
}: XieronSuitePanelProps) {
  const cfg = snapshot.securityConfig;

  // Nightmode local state
  const [nmStart, setNmStart] = useState(cfg.nightmodeStartHour ?? 0);
  const [nmEnd, setNmEnd] = useState(cfg.nightmodeEndHour ?? 7);
  const [nmRestrict, setNmRestrict] = useState(cfg.nightmodeRestrictPerms ?? true);

  // Extra Owner & Whitelist state
  const [ownerId, setOwnerId] = useState('');
  const [ownerTag, setOwnerTag] = useState('');
  const [wlId, setWlId] = useState('');
  const [wlTag, setWlTag] = useState('');
  const [wlEvents, setWlEvents] = useState<string[]>(['channel_delete', 'role_edit']);

  // Server Scan state
  const [scanResult, setScanResult] = useState<SecurityScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');

  // Command Hub state
  const [cmdSearch, setCmdSearch] = useState('');
  const [cmdCat, setCmdCat] = useState<string>('All');
  const [copiedCmd, setCopiedCmd] = useState<string>('');

  const runScan = async () => {
    setScanning(true);
    setScanError('');
    try {
      const res = await authFetch(`/api/guilds/${snapshot.guild.guildId}/security-scan`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Scan failed.');
      setScanResult(data as SecurityScanResult);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to run scan.');
    } finally {
      setScanning(false);
    }
  };

  if (section === 'nightmode') {
    const active = Boolean(cfg.nightmodeEnabled);
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[#F87171] font-medium">Off-Hours Protection</div>
            <h1 className="text-2xl font-semibold text-white">Nightmode Shield</h1>
            <p className="text-sm text-zinc-400 max-w-2xl">
              Automatically restricts high-risk administrator permissions when your staff team goes offline.
            </p>
          </div>
          <AonixActionButton
            buttonKey="customize"
            buttonConfigs={snapshot.branding?.buttonConfigs}
            onClick={() => onJump('button-studio')}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 aonix-card rounded-xl p-6 space-y-6">
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.09]/80">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-lg border flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-[#DC2626]/20 border-[#EF4444]/50 text-[#F87171]'
                      : 'bg-zinc-900 border-zinc-700/70 text-zinc-400'
                  }`}
                >
                  <AonixIcon name="nightmode" className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-base font-semibold text-white">
                    {active ? 'Nightmode Active' : 'Nightmode Standing By'}
                  </div>
                  <div className="text-xs text-zinc-400 font-mono mt-0.5 tabular-nums">
                    Window: {String(nmStart).padStart(2, '0')}:00 – {String(nmEnd).padStart(2, '0')}:00 UTC
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onToggleNightmode({
                    enabled: !active,
                    startHour: nmStart,
                    endHour: nmEnd,
                    restrictPerms: nmRestrict,
                  })
                }
                className={`px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-red-600/20 text-red-200 border border-red-500/40 hover:bg-red-600/30'
                    : 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                }`}
              >
                {active ? 'Disable Nightmode' : 'Activate Nightmode'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs text-zinc-400 space-y-1.5">
                Start Hour (UTC)
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={nmStart}
                  onChange={(e) => setNmStart(Math.max(0, Math.min(23, Number(e.target.value) || 0)))}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#050506] text-white aonix-hairline rounded-md tabular-nums"
                />
              </label>
              <label className="block text-xs text-zinc-400 space-y-1.5">
                End Hour (UTC)
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={nmEnd}
                  onChange={(e) => setNmEnd(Math.max(0, Math.min(23, Number(e.target.value) || 0)))}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#050506] text-white aonix-hairline rounded-md tabular-nums"
                />
              </label>
            </div>

            <label className="flex items-start gap-3 p-4 rounded-lg bg-[#050506] aonix-hairline cursor-pointer">
              <input
                type="checkbox"
                checked={nmRestrict}
                onChange={(e) => setNmRestrict(e.target.checked)}
                className="accent-red-600 w-4 h-4 mt-0.5"
              />
              <div>
                <div className="text-sm font-medium text-white">
                  Strip Dangerous Permissions While Offline
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  Temporarily pauses Manage Roles, Manage Channels, Webhooks, and Ban permissions for non-owner staff roles during Nightmode.
                </div>
              </div>
            </label>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onToggleNightmode({
                    enabled: active,
                    startHour: nmStart,
                    endHour: nmEnd,
                    restrictPerms: nmRestrict,
                  })
                }
                className="px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer"
              >
                Save Nightmode Schedule
              </button>
            </div>
          </div>

          <div className="aonix-card rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-white">Restricted Permissions Matrix</h2>
            <div className="divide-y divide-white/[0.09]/70 text-xs">
              {[
                { name: 'Administrator', policy: 'Held for Owner / Extra Owners' },
                { name: 'Manage Channels', policy: 'Paused during Nightmode' },
                { name: 'Manage Roles', policy: 'Paused during Nightmode' },
                { name: 'Manage Webhooks', policy: 'Hard blocked' },
                { name: 'Ban / Kick Members', policy: 'Rate limited to 1/min' },
                { name: 'Bot Additions', policy: 'Quarantined immediately' },
              ].map((row) => (
                <div key={row.name} className="py-3 flex items-center justify-between gap-3">
                  <span className="text-zinc-200 font-medium">{row.name}</span>
                  <span className="text-zinc-400 text-right">{row.policy}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'extra-owners') {
    const extraOwners = cfg.extraOwners ?? [];
    const whitelistUsers = cfg.whitelistUsers ?? [];

    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="text-xs text-[#F87171] font-medium">Trusted Authority</div>
          <h1 className="text-2xl font-semibold text-white">Extra Owners & Whitelist</h1>
          <p className="text-sm text-zinc-400 max-w-2xl">
            Assign trusted Discord co-owners and configure granular anti-nuke event exemptions per user ID.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Extra Owners */}
          <div className="aonix-card rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#DC2626]/15 border border-[#DC2626]/35 flex items-center justify-center text-[#F87171]">
                <AonixIcon name="extra-owner" className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Extra Owners</h2>
                <p className="text-xs text-zinc-400">Can manage Anti-Nuke, Nightmode, and Whitelist rules.</p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!ownerId.trim() || !ownerTag.trim()) return;
                await onAddExtraOwner(ownerId.trim(), ownerTag.trim());
                setOwnerId('');
                setOwnerTag('');
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              <input
                type="text"
                required
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                placeholder="Discord User ID"
                className="px-3 py-2 text-xs font-mono bg-[#050506] text-white aonix-hairline rounded-md"
              />
              <input
                type="text"
                required
                value={ownerTag}
                onChange={(e) => setOwnerTag(e.target.value)}
                placeholder="Username / Tag"
                className="px-3 py-2 text-xs bg-[#050506] text-white aonix-hairline rounded-md"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-3 py-2 text-xs font-medium text-white aonix-btn-crimson rounded-md flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Owner
              </button>
            </form>

            <div className="divide-y divide-white/[0.09]/70">
              {extraOwners.length === 0 ? (
                <div className="py-6 text-xs text-zinc-400 text-center">
                  No extra owners configured. Only the primary server owner has full override rights.
                </div>
              ) : (
                extraOwners.map((owner) => (
                  <div key={owner.userId} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">{owner.tag}</div>
                      <div className="text-xs font-mono text-zinc-400">{owner.userId}</div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRemoveExtraOwner(owner.userId)}
                      className="p-1.5 text-zinc-400 hover:text-red-400 cursor-pointer"
                      aria-label={`Remove ${owner.tag}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Anti-Nuke Whitelist Users */}
          <div className="aonix-card rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-600/12 border border-red-500/35 flex items-center justify-center text-red-400">
                <AonixIcon name="shield" className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Anti-Nuke Whitelist Users</h2>
                <p className="text-xs text-zinc-400">Least-privilege event exemptions for trusted staff.</p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!wlId.trim() || !wlTag.trim() || wlEvents.length === 0) return;
                await onAddWhitelistUser(wlId.trim(), wlTag.trim(), wlEvents);
                setWlId('');
                setWlTag('');
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={wlId}
                  onChange={(e) => setWlId(e.target.value)}
                  placeholder="Discord User ID"
                  className="px-3 py-2 text-xs font-mono bg-[#050506] text-white aonix-hairline rounded-md"
                />
                <input
                  type="text"
                  required
                  value={wlTag}
                  onChange={(e) => setWlTag(e.target.value)}
                  placeholder="Staff Name"
                  className="px-3 py-2 text-xs bg-[#050506] text-white aonix-hairline rounded-md"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {EXEMPT_EVENT_OPTIONS.map((ev) => {
                  const selected = wlEvents.includes(ev.key);
                  return (
                    <button
                      key={ev.key}
                      type="button"
                      onClick={() =>
                        setWlEvents((prev) =>
                          prev.includes(ev.key) ? prev.filter((k) => k !== ev.key) : [...prev, ev.key],
                        )
                      }
                      className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#DC2626]/20 border-[#EF4444]/60 text-white'
                          : 'bg-[#050506] border-white/[0.09] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {ev.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={busy || wlEvents.length === 0}
                className="w-full py-2 text-xs font-medium text-white aonix-btn-crimson disabled:opacity-50 rounded-md cursor-pointer"
              >
                Save Whitelist Entry
              </button>
            </form>

            <div className="divide-y divide-white/[0.09]/70">
              {whitelistUsers.length === 0 ? (
                <div className="py-5 text-xs text-zinc-400 text-center">
                  No user exemptions added yet. All staff remain under anti-nuke thresholds.
                </div>
              ) : (
                whitelistUsers.map((entry) => (
                  <div key={entry.userId} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="text-sm font-medium text-white truncate">
                        {entry.tag}{' '}
                        <span className="text-xs font-mono text-zinc-400">{entry.userId}</span>
                      </div>
                      <div className="text-[11px] font-mono text-[#F87171]">
                        {entry.exemptEvents.join(', ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRemoveWhitelistUser(entry.userId)}
                      className="p-1.5 text-zinc-400 hover:text-red-400 cursor-pointer shrink-0"
                      aria-label={`Remove ${entry.tag}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'server-scan') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[#F87171] font-medium">Hardening Diagnostic</div>
            <h1 className="text-2xl font-semibold text-white">Full Server Security Scan</h1>
            <p className="text-sm text-zinc-400 max-w-2xl">
              Audits Anti-Nuke, Webhook Kill Switch, Role Hierarchy, Autologs, Nightmode, Extra Owners, and incident posture against PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            disabled={scanning}
            onClick={runScan}
            className="px-4 py-2.5 text-sm font-medium text-white aonix-btn-crimson disabled:opacity-60 rounded-md flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AonixIcon name="server-scan" className="w-4 h-4" />
            {scanning ? 'Scanning Server...' : 'Run Security Scan'}
          </button>
        </div>

        {scanError && (
          <div className="p-4 rounded-lg bg-red-950/60 border border-red-500/40 text-sm text-red-200">
            {scanError}
          </div>
        )}

        {!scanResult ? (
          <div className="aonix-card rounded-xl p-10 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-xl bg-[#DC2626]/15 border border-[#DC2626]/35 flex items-center justify-center text-[#F87171]">
              <AonixIcon name="server-scan" className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-white">Ready to Audit {snapshot.guild.name}</h2>
              <p className="text-sm text-zinc-400 max-w-md mx-auto">
                Run a full 9-point diagnostic inspired by XIERON to identify unprotected webhooks, missing audit logs, or inactive Nightmode coverage.
              </p>
            </div>
            <button
              type="button"
              onClick={runScan}
              disabled={scanning}
              className="px-5 py-2.5 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer"
            >
              Start Full Audit
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="aonix-card rounded-xl p-5">
                <div className="text-xs text-zinc-400">Audit Score</div>
                <div className="text-3xl font-semibold text-white font-mono tabular-nums mt-1">
                  {scanResult.score}
                  <span className="text-sm text-zinc-500 font-normal">/100</span>
                </div>
              </div>
              <div className="aonix-card rounded-xl p-5">
                <div className="text-xs text-zinc-400">Passed Checks</div>
                <div className="text-3xl font-semibold text-white font-mono tabular-nums mt-1">
                  {scanResult.passed}
                </div>
              </div>
              <div className="aonix-card rounded-xl p-5">
                <div className="text-xs text-zinc-400">Warnings</div>
                <div className="text-3xl font-semibold text-red-300 font-mono tabular-nums mt-1">
                  {scanResult.warnings}
                </div>
              </div>
              <div className="aonix-card rounded-xl p-5">
                <div className="text-xs text-zinc-400">Critical Findings</div>
                <div className="text-3xl font-semibold text-red-400 font-mono tabular-nums mt-1">
                  {scanResult.critical}
                </div>
              </div>
            </div>

            {scanResult.fixableCount > 0 && (
              <div className="aonix-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-white">
                    {scanResult.fixableCount} finding(s) can be hardened automatically
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Runs 1-Click Zero-Nuke Setup to lock webhooks, enable audit logs, and enforce hierarchy rules.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await onRunOneClick('zero-nuke');
                    await runScan();
                  }}
                  className="px-4 py-2 text-xs font-medium text-white aonix-btn-crimson rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Auto-Fix All Now
                </button>
              </div>
            )}

            <div className="aonix-card rounded-xl divide-y divide-white/[0.09]/70">
              {scanResult.checks.map((check) => (
                <div key={check.key} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-white">{check.label}</span>
                      <span className="text-[11px] font-mono text-zinc-500">{check.category}</span>
                    </div>
                    <p className="text-xs text-zinc-400">{check.detail}</p>
                  </div>
                  <span
                    className={`text-xs font-mono font-semibold uppercase whitespace-nowrap shrink-0 ${
                      check.status === 'pass'
                        ? 'text-white'
                        : check.status === 'warn'
                          ? 'text-red-300'
                          : 'text-red-400'
                    }`}
                  >
                    {check.status === 'pass' ? '[PASS]' : check.status === 'warn' ? '[WARN]' : '[FAIL]'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Command Hub
  const categories = ['All', 'Security', 'Autologs', 'Automation', 'Moderation', 'Voice'];
  const filtered = SLASH_COMMANDS.filter((item) => {
    const matchCat = cmdCat === 'All' || item.category === cmdCat;
    const q = cmdSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      item.cmd.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.usage.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const handleCopy = (usage: string) => {
    navigator.clipboard?.writeText(usage).catch(() => {});
    setCopiedCmd(usage);
    setTimeout(() => setCopiedCmd(''), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="text-xs text-[#F87171] font-medium">Slash Command Reference</div>
        <h1 className="text-2xl font-semibold text-white">Command Hub</h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          Complete AONIX CORE command suite inspired by XIERON — formatted with clean ASCII tags and zero Unicode emojis.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1 p-1 bg-[#0D0D10] aonix-hairline rounded-lg w-fit">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCmdCat(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                cmdCat === cat ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={cmdSearch}
          onChange={(e) => setCmdSearch(e.target.value)}
          placeholder="Search commands..."
          className="px-3 py-2 text-sm bg-[#0D0D10] text-white aonix-hairline rounded-lg sm:w-64"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <div key={item.cmd} className="aonix-card rounded-xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold font-mono text-[#F87171]">{item.cmd}</span>
                  <span className="text-[11px] text-zinc-500">{item.category}</span>
                </div>
                <p className="text-xs text-zinc-300 mt-1">{item.description}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(item.usage)}
                className="p-2 rounded-md bg-[#050506] aonix-hairline text-zinc-300 hover:text-white shrink-0 cursor-pointer"
                aria-label={`Copy ${item.cmd}`}
              >
                {copiedCmd === item.usage ? (
                  <Check className="w-3.5 h-3.5 text-white" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.09]/70">
              <code className="text-[11px] font-mono text-zinc-300 truncate">{item.usage}</code>
              <span className="text-[11px] text-zinc-500 whitespace-nowrap shrink-0">
                {item.permission}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
