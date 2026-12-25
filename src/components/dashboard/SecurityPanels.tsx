import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AonixIcon } from '../../../packages/icons/src/AonixIcons.tsx';
import type { DashboardSection, GuildSnapshot, SecurityConfig } from '../../types/aonix.ts';

interface SecurityPanelsProps {
  section: DashboardSection;
  snapshot: GuildSnapshot;
  onSaveSecurity: (patch: Partial<SecurityConfig>) => Promise<void>;
  onResolveIncident: (id: number, rollback: boolean) => Promise<void>;
  onAddBot: (botId: string, botName: string, permissionsSummary: string) => Promise<void>;
  onDeleteBot: (id: number) => Promise<void>;
  busy: boolean;
}

export function SecurityPanels({
  section,
  snapshot,
  onSaveSecurity,
  onResolveIncident,
  onAddBot,
  onDeleteBot,
  busy,
}: SecurityPanelsProps) {
  const [draft, setDraft] = useState<SecurityConfig>(snapshot.securityConfig);
  const [botId, setBotId] = useState('');
  const [botName, setBotName] = useState('');
  const [botPerms, setBotPerms] = useState('Read Messages, Send Embeds');
  const [domainInput, setDomainInput] = useState('');

  useEffect(() => {
    setDraft(snapshot.securityConfig);
  }, [snapshot.securityConfig, snapshot.guild.guildId]);

  if (section === 'security-center') {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-white">Security Center</h1>
          <p className="text-sm text-zinc-400">
            Evidence-backed incident reports, containment status, and authorized bot whitelist for {snapshot.guild.name}.
          </p>
        </div>

        <div className="aonix-card rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.09] text-xs text-zinc-400">
              <tr>
                <th className="py-3.5 px-5 font-medium">Incident</th>
                <th className="py-3.5 px-5 font-medium">Vector</th>
                <th className="py-3.5 px-5 font-medium">Signals</th>
                <th className="py-3.5 px-5 font-medium">Status</th>
                <th className="py-3.5 px-5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.09]/60">
              {snapshot.incidents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-5 text-center text-zinc-400">
                    No incidents logged for this server.
                  </td>
                </tr>
              ) : (
                snapshot.incidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-white/[0.09]/20">
                    <td className="py-3.5 px-5">
                      <div className="font-mono text-xs text-white">{inc.incidentCode} · {inc.actorTag}</div>
                      <div className="text-sm text-zinc-300 mt-0.5">{inc.title}</div>
                      <div className="text-xs text-zinc-500 mt-0.5">{inc.summary}</div>
                    </td>
                    <td className="py-3.5 px-5 text-xs font-mono text-zinc-300">{inc.type}</td>
                    <td className="py-3.5 px-5 text-xs font-mono tabular-nums text-zinc-300">
                      {inc.signalCount}
                    </td>
                    <td className="py-3.5 px-5 text-xs">
                      <span
                        className={
                          inc.status === 'resolved'
                            ? 'text-white'
                            : inc.severity === 'critical'
                              ? 'text-red-400'
                              : 'text-red-300'
                        }
                      >
                        {inc.severity} · {inc.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {inc.status !== 'resolved' ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onResolveIncident(inc.id, inc.rollbackAvailable)}
                          className="px-3 py-1.5 text-xs font-medium text-white aonix-btn-crimson rounded-md cursor-pointer disabled:opacity-60"
                        >
                          {inc.rollbackAvailable ? 'Rollback & Resolve' : 'Resolve'}
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-500">Closed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Bot Whitelist Manager */}
        <div className="aonix-card rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-3">
            <AonixIcon name="anti-bot" className="w-5 h-5 text-[#F87171]" />
            <div>
              <h2 className="text-base font-semibold text-white">Verified Bot Whitelist</h2>
              <p className="text-xs text-zinc-400">
                Only approved Discord bot IDs may bypass anti-bot quarantine rules.
              </p>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!botId.trim() || !botName.trim()) return;
              await onAddBot(botId.trim(), botName.trim(), botPerms.trim());
              setBotId('');
              setBotName('');
            }}
            className="grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <input
              type="text"
              value={botId}
              onChange={(e) => setBotId(e.target.value)}
              placeholder="Bot ID (10-22 digits)"
              className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md font-mono"
            />
            <input
              type="text"
              value={botName}
              onChange={(e) => setBotName(e.target.value)}
              placeholder="Bot display name"
              className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            />
            <input
              type="text"
              value={botPerms}
              onChange={(e) => setBotPerms(e.target.value)}
              placeholder="Scoped permissions"
              className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer disabled:opacity-60"
            >
              Add to Whitelist
            </button>
          </form>

          <div className="divide-y divide-white/[0.09]/60">
            {snapshot.whitelistBots.length === 0 ? (
              <p className="text-sm text-zinc-400 py-3">No whitelisted bots configured yet.</p>
            ) : (
              snapshot.whitelistBots.map((bot) => (
                <div key={bot.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-white">
                      {bot.botName}{' '}
                      <span className="font-mono text-xs text-zinc-500">({bot.botId})</span>
                    </div>
                    <div className="text-xs text-zinc-400">{bot.permissionsSummary}</div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDeleteBot(bot.id)}
                    className="p-2 text-zinc-400 hover:text-red-400 cursor-pointer"
                    aria-label={`Remove ${bot.botName}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (section === 'anti-nuke') {
    return (
      <PolicyShell
        title="Anti-Nuke Protection"
        description="Threshold controls for destructive bursts across channels, roles, bans, kicks, webhooks, and dangerous permission escalations."
        icon="anti-nuke"
        enabled={draft.antiNukeEnabled}
        onToggleEnabled={(v) => setDraft({ ...draft, antiNukeEnabled: v })}
        onSave={() =>
          onSaveSecurity({
            antiNukeEnabled: draft.antiNukeEnabled,
            channelDeleteLimit: draft.channelDeleteLimit,
            channelCreateLimit: draft.channelCreateLimit,
            roleDeleteLimit: draft.roleDeleteLimit,
            roleModifyLimit: draft.roleModifyLimit,
            massBanLimit: draft.massBanLimit,
            massKickLimit: draft.massKickLimit,
            webhookAbuseLimit: draft.webhookAbuseLimit,
            dangerousPermGuard: draft.dangerousPermGuard,
            containmentAction: draft.containmentAction,
            antiNukeWindowSec: draft.antiNukeWindowSec,
            requireMultiSignal: draft.requireMultiSignal,
            autoRollbackSafe: draft.autoRollbackSafe,
            vanityGuardEnabled: draft.vanityGuardEnabled,
            webhookKillSwitch: draft.webhookKillSwitch,
            roleHierarchyGuard: draft.roleHierarchyGuard,
            auditAutoSync: draft.auditAutoSync,
          })
        }
        busy={busy}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <NumberField label="Channel delete limit" value={draft.channelDeleteLimit} onChange={(v) => setDraft({ ...draft, channelDeleteLimit: v })} />
          <NumberField label="Channel create limit" value={draft.channelCreateLimit} onChange={(v) => setDraft({ ...draft, channelCreateLimit: v })} />
          <NumberField label="Role delete limit" value={draft.roleDeleteLimit} onChange={(v) => setDraft({ ...draft, roleDeleteLimit: v })} />
          <NumberField label="Role modify limit" value={draft.roleModifyLimit} onChange={(v) => setDraft({ ...draft, roleModifyLimit: v })} />
          <NumberField label="Mass ban limit" value={draft.massBanLimit} onChange={(v) => setDraft({ ...draft, massBanLimit: v })} />
          <NumberField label="Mass kick limit" value={draft.massKickLimit} onChange={(v) => setDraft({ ...draft, massKickLimit: v })} />
          <NumberField label="Webhook abuse limit" value={draft.webhookAbuseLimit} onChange={(v) => setDraft({ ...draft, webhookAbuseLimit: v })} />
          <NumberField label="Sliding window (sec)" value={draft.antiNukeWindowSec} onChange={(v) => setDraft({ ...draft, antiNukeWindowSec: v })} />
          <SelectField
            label="Containment action"
            value={draft.containmentAction}
            options={['quarantine', 'strip-roles', 'kick', 'alert-only']}
            onChange={(v) => setDraft({ ...draft, containmentAction: v })}
          />
        </div>
        <div className="pt-4 border-t border-white/[0.09]/70 grid grid-cols-1 md:grid-cols-3 gap-4">
          <CheckField label="Dangerous permission guard" checked={draft.dangerousPermGuard} onChange={(v) => setDraft({ ...draft, dangerousPermGuard: v })} />
          <CheckField label="Require multiple correlated signals" checked={draft.requireMultiSignal} onChange={(v) => setDraft({ ...draft, requireMultiSignal: v })} />
          <CheckField label="Safe metadata rollback" checked={draft.autoRollbackSafe} onChange={(v) => setDraft({ ...draft, autoRollbackSafe: v })} />
          <CheckField label="Vanity URL hijack guard" checked={Boolean(draft.vanityGuardEnabled ?? true)} onChange={(v) => setDraft({ ...draft, vanityGuardEnabled: v })} />
          <CheckField label="Webhook instant kill switch" checked={Boolean(draft.webhookKillSwitch ?? true)} onChange={(v) => setDraft({ ...draft, webhookKillSwitch: v })} />
          <CheckField label="Role hierarchy anti-escalation" checked={Boolean(draft.roleHierarchyGuard ?? true)} onChange={(v) => setDraft({ ...draft, roleHierarchyGuard: v })} />
        </div>
      </PolicyShell>
    );
  }

  if (section === 'anti-raid') {
    return (
      <PolicyShell
        title="Anti-Raid Defense"
        description="Control join velocity surges, suspicious new accounts, temporary verification modes, and automatic lockdown triggers."
        icon="anti-raid"
        enabled={draft.antiRaidEnabled}
        onToggleEnabled={(v) => setDraft({ ...draft, antiRaidEnabled: v })}
        onSave={() =>
          onSaveSecurity({
            antiRaidEnabled: draft.antiRaidEnabled,
            joinVelocityLimit: draft.joinVelocityLimit,
            joinWindowSec: draft.joinWindowSec,
            minAccountAgeDays: draft.minAccountAgeDays,
            autoLockdownEnabled: draft.autoLockdownEnabled,
            autoVerificationMode: draft.autoVerificationMode,
            raidRestrictionMinutes: draft.raidRestrictionMinutes,
          })
        }
        busy={busy}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <NumberField label="Max joins per window" value={draft.joinVelocityLimit} onChange={(v) => setDraft({ ...draft, joinVelocityLimit: v })} />
          <NumberField label="Join window (sec)" value={draft.joinWindowSec} onChange={(v) => setDraft({ ...draft, joinWindowSec: v })} />
          <NumberField label="Min account age (days)" value={draft.minAccountAgeDays} onChange={(v) => setDraft({ ...draft, minAccountAgeDays: v })} />
          <NumberField label="Restriction duration (min)" value={draft.raidRestrictionMinutes} onChange={(v) => setDraft({ ...draft, raidRestrictionMinutes: v })} />
          <SelectField
            label="Auto verification mode"
            value={draft.autoVerificationMode}
            options={['low', 'medium', 'high', 'highest']}
            onChange={(v) => setDraft({ ...draft, autoVerificationMode: v })}
          />
        </div>
        <div className="pt-4 border-t border-white/[0.09]/70">
          <CheckField label="Automatically trigger server lockdown on verified raid spike" checked={draft.autoLockdownEnabled} onChange={(v) => setDraft({ ...draft, autoLockdownEnabled: v })} />
        </div>
      </PolicyShell>
    );
  }

  if (section === 'anti-spam') {
    return (
      <PolicyShell
        title="Anti-Spam & Flood Guard"
        description="Mitigate message floods, mention spam, emoji spam, and repeated duplicate messages across all guild channels."
        icon="anti-spam"
        enabled={draft.antiSpamEnabled}
        onToggleEnabled={(v) => setDraft({ ...draft, antiSpamEnabled: v })}
        onSave={() =>
          onSaveSecurity({
            antiSpamEnabled: draft.antiSpamEnabled,
            messageRateLimit: draft.messageRateLimit,
            mentionSpamLimit: draft.mentionSpamLimit,
            emojiSpamLimit: draft.emojiSpamLimit,
            duplicateWindowSec: draft.duplicateWindowSec,
            floodProtection: draft.floodProtection,
            spamPunishment: draft.spamPunishment,
          })
        }
        busy={busy}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <NumberField label="Messages per 5 sec" value={draft.messageRateLimit} onChange={(v) => setDraft({ ...draft, messageRateLimit: v })} />
          <NumberField label="Max mentions per message" value={draft.mentionSpamLimit} onChange={(v) => setDraft({ ...draft, mentionSpamLimit: v })} />
          <NumberField label="Max emojis per message" value={draft.emojiSpamLimit} onChange={(v) => setDraft({ ...draft, emojiSpamLimit: v })} />
          <NumberField label="Duplicate window (sec)" value={draft.duplicateWindowSec} onChange={(v) => setDraft({ ...draft, duplicateWindowSec: v })} />
          <SelectField
            label="Enforcement punishment"
            value={draft.spamPunishment}
            options={['warn', 'mute', 'timeout', 'kick']}
            onChange={(v) => setDraft({ ...draft, spamPunishment: v })}
          />
        </div>
        <div className="pt-4 border-t border-white/[0.09]/70">
          <CheckField label="Enable adaptive flood burst protection" checked={draft.floodProtection} onChange={(v) => setDraft({ ...draft, floodProtection: v })} />
        </div>
      </PolicyShell>
    );
  }

  // anti-phishing
  return (
    <PolicyShell
      title="Anti-Phishing & Link Filtering"
      description="Block malicious domains, suspicious attachments, credential lures, and configure guild-specific allow/block lists."
      icon="anti-phishing"
      enabled={draft.antiPhishingEnabled}
      onToggleEnabled={(v) => setDraft({ ...draft, antiPhishingEnabled: v })}
      onSave={() =>
        onSaveSecurity({
          antiPhishingEnabled: draft.antiPhishingEnabled,
          blockMaliciousLinks: draft.blockMaliciousLinks,
          blockSuspiciousAttachments: draft.blockSuspiciousAttachments,
          scamHeuristicLevel: draft.scamHeuristicLevel,
          blockedDomains: draft.blockedDomains,
          allowedDomains: draft.allowedDomains,
        })
      }
      busy={busy}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CheckField label="Block malicious links" checked={draft.blockMaliciousLinks} onChange={(v) => setDraft({ ...draft, blockMaliciousLinks: v })} />
        <CheckField label="Alert on suspicious attachments" checked={draft.blockSuspiciousAttachments} onChange={(v) => setDraft({ ...draft, blockSuspiciousAttachments: v })} />
        <SelectField
          label="Heuristic sensitivity"
          value={draft.scamHeuristicLevel}
          options={['standard', 'strict', 'paranoid']}
          onChange={(v) => setDraft({ ...draft, scamHeuristicLevel: v })}
        />
      </div>

      <div className="pt-5 border-t border-white/[0.09]/70 space-y-3">
        <div className="text-sm font-medium text-white">Blocked Domains</div>
        <div className="flex gap-2">
          <input
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="example-scam.domain"
            className="flex-1 px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md font-mono"
          />
          <button
            type="button"
            onClick={() => {
              const clean = domainInput.trim().toLowerCase();
              if (clean && !draft.blockedDomains.includes(clean)) {
                setDraft({ ...draft, blockedDomains: [...draft.blockedDomains, clean] });
              }
              setDomainInput('');
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-white/[0.09] hover:bg-zinc-700 rounded-md cursor-pointer"
          >
            Add
          </button>
        </div>
        <div className="divide-y divide-white/[0.09]/60">
          {draft.blockedDomains.map((dom) => (
            <div key={dom} className="py-2 flex items-center justify-between text-xs font-mono text-zinc-300">
              <span>{dom}</span>
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, blockedDomains: draft.blockedDomains.filter((d) => d !== dom) })
                }
                className="text-zinc-500 hover:text-red-400 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </PolicyShell>
  );
}

function PolicyShell({
  title,
  description,
  icon,
  enabled,
  onToggleEnabled,
  onSave,
  busy,
  children,
}: {
  title: string;
  description: string;
  icon: 'anti-nuke' | 'anti-raid' | 'anti-spam' | 'anti-phishing';
  enabled: boolean;
  onToggleEnabled: (next: boolean) => void;
  onSave: () => Promise<void>;
  busy: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0D0D10] aonix-hairline flex items-center justify-center text-[#F87171] shrink-0">
            <AonixIcon name={icon} className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-white">{title}</h1>
            <p className="text-sm text-zinc-400 mt-0.5 max-w-2xl">{description}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggleEnabled(!enabled)}
          className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            enabled
              ? 'bg-white/[0.08] text-white border border-white/25'
              : 'bg-white/[0.09] text-zinc-300 border border-zinc-700'
          }`}
        >
          {enabled ? 'Enabled' : 'Disabled'}
        </button>
      </div>

      <div className="aonix-card rounded-xl p-6 space-y-6">
        {children}
        <div className="pt-4 border-t border-white/[0.09]/70 flex justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={onSave}
            className="px-5 py-2.5 text-sm font-medium text-white aonix-btn-crimson disabled:opacity-60 rounded-md transition-colors cursor-pointer"
          >
            {busy ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block text-xs text-zinc-400">
      {label}
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white font-mono tabular-nums aonix-hairline rounded-md focus:outline-none focus:border-[#DC2626]"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-xs text-zinc-400">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md focus:outline-none focus:border-[#DC2626]"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </label>
  );
}

function CheckField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-red-600 rounded"
      />
      <span>{label}</span>
    </label>
  );
}
