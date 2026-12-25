import React, { useState } from 'react';
import { DEFAULT_AUDIT_CHANNELS, MODULE_CATALOG } from '../../../packages/shared/src/plans.ts';
import type { AuditChannelConfig, DashboardSection, GuildSnapshot } from '../../types/aonix.ts';
import { AonixActionButton } from './AonixActionButton.tsx';

interface ModulesPanelProps {
  section: DashboardSection;
  snapshot: GuildSnapshot;
  onToggleModule: (moduleKey: string, enabled: boolean, configJson?: Record<string, unknown>) => Promise<void>;
  onCreateTicket: (category: string, subject: string) => Promise<void>;
  onUpdateTicket: (id: number, status: 'open' | 'in_progress' | 'closed') => Promise<void>;
  onCreateGiveaway: (payload: {
    title: string;
    prize: string;
    winnersCount: number;
    durationDays: number;
  }) => Promise<void>;
  onSyncAuditLogs?: (channels?: AuditChannelConfig[]) => Promise<void>;
  onCreateAutomationRule?: (payload: {
    ruleType: 'autoresponder' | 'autoreact' | 'custom_role';
    triggerText: string;
    responseText: string;
    colorHex: string;
  }) => Promise<void>;
  onToggleAutomationRule?: (id: number, enabled: boolean) => Promise<void>;
  onDeleteAutomationRule?: (id: number) => Promise<void>;
  busy: boolean;
}

const SECTION_TO_MODULE_KEY: Record<string, string> = {
  'auto-mod': 'autoMod',
  welcome: 'welcome',
  'auto-role': 'autoRole',
  'reaction-roles': 'reactionRoles',
  tickets: 'tickets',
  giveaways: 'giveaways',
  leveling: 'leveling',
  economy: 'economy',
  logging: 'logging',
  integrations: 'integrations',
  'bot-settings': 'botSettings',
  'auto-responder': 'autoMod',
  'custom-roles': 'autoRole',
};

export function ModulesPanel({
  section,
  snapshot,
  onToggleModule,
  onCreateTicket,
  onUpdateTicket,
  onCreateGiveaway,
  onSyncAuditLogs,
  onCreateAutomationRule,
  onToggleAutomationRule,
  onDeleteAutomationRule,
  busy,
}: ModulesPanelProps) {
  const [ticketCat, setTicketCat] = useState('Support');
  const [ticketSubject, setTicketSubject] = useState('');
  const [gwTitle, setGwTitle] = useState('');
  const [gwPrize, setGwPrize] = useState('');
  const [gwWinners, setGwWinners] = useState(1);
  const [gwDays, setGwDays] = useState(7);
  const [logFilter, setLogFilter] = useState('all');
  const [auditDraft, setAuditDraft] = useState<AuditChannelConfig[]>(
    snapshot.branding?.auditChannels && snapshot.branding.auditChannels.length > 0
      ? snapshot.branding.auditChannels
      : DEFAULT_AUDIT_CHANNELS,
  );
  const autoRoleMod = snapshot.modules.find((m) => m.moduleKey === 'autoRole');
  const existingAutoRoleCfg = (autoRoleMod?.configJson ?? {}) as Record<string, string>;
  const [humanRole, setHumanRole] = useState(existingAutoRoleCfg['humanRole'] ?? '@Member');
  const [botRole, setBotRole] = useState(existingAutoRoleCfg['botRole'] ?? '@Verified Bot');
  const [humanNick, setHumanNick] = useState(existingAutoRoleCfg['humanNick'] ?? '[MEM] {user}');
  const [botNick, setBotNick] = useState(existingAutoRoleCfg['botNick'] ?? '[BOT] {user}');

  const [ruleType, setRuleType] = useState<'autoresponder' | 'autoreact'>('autoresponder');
  const [ruleTrigger, setRuleTrigger] = useState('');
  const [ruleResponse, setRuleResponse] = useState('');
  const [customRoleName, setCustomRoleName] = useState('');
  const [customRoleReq, setCustomRoleReq] = useState('Server Booster / Trusted');
  const [customRoleColor, setCustomRoleColor] = useState('#EF4444');

  if (section === 'audit-history') {
    const logs =
      logFilter === 'all'
        ? snapshot.auditLogs
        : snapshot.auditLogs.filter((l) => l.category === logFilter);

    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-white">Audit History</h1>
          <p className="text-sm text-zinc-400">
            Immutable operational record of security events, policy edits, and billing updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D0D10] aonix-hairline rounded-lg w-fit">
          {['all', 'security', 'moderation', 'config', 'branding', 'billing', 'modules'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setLogFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                logFilter === cat ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="aonix-card rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.09] text-xs text-zinc-400">
              <tr>
                <th className="py-3.5 px-5 font-medium">Action</th>
                <th className="py-3.5 px-5 font-medium">Actor</th>
                <th className="py-3.5 px-5 font-medium">Category</th>
                <th className="py-3.5 px-5 font-medium text-right">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.09]/60">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-zinc-400">
                    No audit records found for this filter.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3.5 px-5">
                      <div className="text-sm text-white">{log.action}</div>
                      <div className="text-xs text-zinc-400 mt-0.5">{log.details}</div>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-zinc-300 font-mono">{log.actor}</td>
                    <td className="py-3.5 px-5 text-xs text-zinc-400 font-mono">{log.category}</td>
                    <td className="py-3.5 px-5 text-right text-xs font-mono">
                      <span
                        className={
                          log.severity === 'critical'
                            ? 'text-red-400'
                            : log.severity === 'warning'
                              ? 'text-red-300'
                              : 'text-zinc-400'
                        }
                      >
                        {log.severity}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const moduleKey = SECTION_TO_MODULE_KEY[section] ?? 'autoMod';
  const catalogMeta = MODULE_CATALOG.find((m) => m.key === moduleKey) ?? MODULE_CATALOG[0];
  const state = snapshot.modules.find((m) => m.moduleKey === moduleKey);
  const enabled = state?.enabled ?? false;

  const headerCategory =
    section === 'auto-responder' || section === 'custom-roles'
      ? 'Automation'
      : catalogMeta.category;
  const headerTitle =
    section === 'auto-responder'
      ? 'Auto-Responder & Auto-React'
      : section === 'custom-roles'
        ? 'Custom Roles Setup'
        : section === 'auto-role'
          ? 'Autorole & Autonick'
          : catalogMeta.name;
  const headerDesc =
    section === 'auto-responder'
      ? 'Create keyword-triggered replies and ASCII reaction tags for your server with zero Unicode emojis.'
      : section === 'custom-roles'
        ? 'Configure personal claimable roles, accent colors, and eligibility criteria.'
        : catalogMeta.description;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-[#F87171] font-medium">{headerCategory}</div>
          <h1 className="text-2xl font-semibold text-white">{headerTitle}</h1>
          <p className="text-sm text-zinc-400 max-w-2xl">{headerDesc}</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => onToggleModule(moduleKey, !enabled, state?.configJson)}
          className={`px-4 py-2 text-xs font-medium rounded-md cursor-pointer shrink-0 ${
            enabled
              ? 'bg-white/[0.08] text-white border border-white/25'
              : 'bg-white/[0.09] text-zinc-300 border border-zinc-700'
          }`}
        >
          {enabled ? 'Enabled' : 'Disabled'}
        </button>
      </div>

      {section === 'logging' && onSyncAuditLogs && (
        <div className="aonix-card rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">1-Click Audit Log Channel Setup</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Customize target Discord log channels and sync the entire suite in a single click.
              </p>
            </div>
            <AonixActionButton
              buttonKey="auditSetup"
              buttonConfigs={snapshot.branding?.buttonConfigs}
              disabled={busy}
              onClick={() => onSyncAuditLogs(auditDraft)}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {auditDraft.map((ch, idx) => (
              <div
                key={ch.key}
                className="p-4 rounded-lg bg-[#050506] aonix-hairline space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">{ch.label}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...auditDraft];
                      next[idx] = { ...ch, enabled: !ch.enabled };
                      setAuditDraft(next);
                    }}
                    className={`text-xs font-mono cursor-pointer ${
                      ch.enabled ? 'text-white' : 'text-zinc-500'
                    }`}
                  >
                    {ch.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <input
                  type="text"
                  value={ch.channelName}
                  onChange={(e) => {
                    const next = [...auditDraft];
                    next[idx] = { ...ch, channelName: e.target.value };
                    setAuditDraft(next);
                  }}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-[#0D0D10] text-[#F87171] aonix-hairline rounded"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'auto-role' && (
        <div className="aonix-card rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white">Human vs. Bot Autorole & Autonick</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Assign separate join roles and automatic nickname formats for human members and verified bots.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block text-xs text-zinc-400 space-y-1.5">
              Human Join Role
              <input
                type="text"
                value={humanRole}
                onChange={(e) => setHumanRole(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md font-mono"
              />
            </label>
            <label className="block text-xs text-zinc-400 space-y-1.5">
              Bot Join Role
              <input
                type="text"
                value={botRole}
                onChange={(e) => setBotRole(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md font-mono"
              />
            </label>
            <label className="block text-xs text-zinc-400 space-y-1.5">
              Human Autonick Template
              <input
                type="text"
                value={humanNick}
                onChange={(e) => setHumanNick(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#050506] text-[#F87171] aonix-hairline rounded-md font-mono"
              />
            </label>
            <label className="block text-xs text-zinc-400 space-y-1.5">
              Bot Autonick Template
              <input
                type="text"
                value={botNick}
                onChange={(e) => setBotNick(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#050506] text-[#F87171] aonix-hairline rounded-md font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onToggleModule('autoRole', true, {
                  ...(autoRoleMod?.configJson ?? {}),
                  humanRole,
                  botRole,
                  humanNick,
                  botNick,
                })
              }
              className="px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer"
            >
              Save Autorole & Autonick
            </button>
          </div>
        </div>
      )}

      {section === 'auto-responder' && onCreateAutomationRule && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!ruleTrigger.trim() || !ruleResponse.trim()) return;
              await onCreateAutomationRule({
                ruleType,
                triggerText: ruleTrigger.trim(),
                responseText: ruleResponse.trim(),
                colorHex: ruleType === 'autoreact' ? '#EF4444' : '#DC2626',
              });
              setRuleTrigger('');
              setRuleResponse('');
            }}
            className="aonix-card rounded-xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-white">Auto-Responder & Auto-React Rules</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure keyword-triggered replies or ASCII reaction tags with zero Unicode emojis.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                value={ruleType}
                onChange={(e) => setRuleType(e.target.value as 'autoresponder' | 'autoreact')}
                className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
              >
                <option value="autoresponder">Auto-Responder</option>
                <option value="autoreact">Auto-React Tag</option>
              </select>
              <input
                type="text"
                required
                value={ruleTrigger}
                onChange={(e) => setRuleTrigger(e.target.value)}
                placeholder="Trigger keyword"
                className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
              />
              <input
                type="text"
                required
                value={ruleResponse}
                onChange={(e) => setRuleResponse(e.target.value)}
                placeholder={ruleType === 'autoreact' ? 'Tag e.g. [ALERT]' : 'Bot reply text'}
                className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer"
              >
                Add Rule
              </button>
            </div>
          </form>

          <div className="aonix-card rounded-xl divide-y divide-white/[0.09]/70">
            {(snapshot.automationRules ?? []).filter((r) => r.ruleType !== 'custom_role').length === 0 ? (
              <div className="p-6 text-sm text-zinc-400">No auto-responder or auto-react rules yet.</div>
            ) : (
              (snapshot.automationRules ?? [])
                .filter((r) => r.ruleType !== 'custom_role')
                .map((r) => (
                  <div key={r.id} className="p-5 flex items-center justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className="text-[#F87171] uppercase">{r.ruleType}</span>
                        <span className="text-zinc-600">·</span>
                        <span className="text-white">"{r.triggerText}"</span>
                      </div>
                      <div className="text-sm text-zinc-300 truncate">{r.responseText}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onToggleAutomationRule?.(r.id, !r.enabled)}
                        className={`text-xs font-mono cursor-pointer ${
                          r.enabled ? 'text-white' : 'text-zinc-500'
                        }`}
                      >
                        {r.enabled ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onDeleteAutomationRule?.(r.id)}
                        className="text-xs text-zinc-400 hover:text-red-400 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {section === 'custom-roles' && onCreateAutomationRule && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!customRoleName.trim()) return;
              await onCreateAutomationRule({
                ruleType: 'custom_role',
                triggerText: customRoleName.trim(),
                responseText: customRoleReq.trim() || 'Booster / Trusted',
                colorHex: customRoleColor,
              });
              setCustomRoleName('');
            }}
            className="aonix-card rounded-xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-white">Custom Roles Setup</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure personal claimable roles, accent colors, and eligibility rules like XIERON.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={customRoleName}
                onChange={(e) => setCustomRoleName(e.target.value)}
                placeholder="Role name"
                className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
              />
              <input
                type="text"
                value={customRoleReq}
                onChange={(e) => setCustomRoleReq(e.target.value)}
                placeholder="Eligibility requirement"
                className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
              />
              <input
                type="color"
                value={customRoleColor}
                onChange={(e) => setCustomRoleColor(e.target.value)}
                className="w-full h-10 px-1 py-1 bg-[#050506] aonix-hairline rounded-md cursor-pointer"
                aria-label="Role color"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer"
              >
                Create Custom Role
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(snapshot.automationRules ?? [])
              .filter((r) => r.ruleType === 'custom_role')
              .map((r) => (
                <div key={r.id} className="aonix-card rounded-xl p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: r.colorHex }}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{r.triggerText}</div>
                      <div className="text-xs text-zinc-400 truncate">{r.responseText}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDeleteAutomationRule?.(r.id)}
                    className="text-xs text-zinc-400 hover:text-red-400 cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {section === 'tickets' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!ticketSubject.trim()) return;
              await onCreateTicket(ticketCat, ticketSubject.trim());
              setTicketSubject('');
            }}
            className="aonix-card rounded-xl p-6 grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <select
              value={ticketCat}
              onChange={(e) => setTicketCat(e.target.value)}
              className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            >
              <option>Support</option>
              <option>Appeal</option>
              <option>Access</option>
              <option>Security Report</option>
            </select>
            <input
              type="text"
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Ticket subject"
              className="md:col-span-2 px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer"
            >
              Create Ticket
            </button>
          </form>

          <div className="aonix-card rounded-xl divide-y divide-white/[0.09]/60">
            {snapshot.tickets.length === 0 ? (
              <div className="p-6 text-sm text-zinc-400">No support tickets yet.</div>
            ) : (
              snapshot.tickets.map((t) => (
                <div key={t.id} className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono text-zinc-400">
                      TKT-{t.ticketNumber} · {t.category} · {t.author}
                    </div>
                    <div className="text-sm text-white mt-0.5">{t.subject}</div>
                  </div>
                  <select
                    value={t.status}
                    onChange={(e) =>
                      onUpdateTicket(t.id, e.target.value as 'open' | 'in_progress' | 'closed')
                    }
                    className="px-2.5 py-1.5 text-xs bg-[#050506] text-white aonix-hairline rounded-md"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {section === 'giveaways' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!gwTitle.trim() || !gwPrize.trim()) return;
              await onCreateGiveaway({
                title: gwTitle.trim(),
                prize: gwPrize.trim(),
                winnersCount: gwWinners,
                durationDays: gwDays,
              });
              setGwTitle('');
              setGwPrize('');
            }}
            className="aonix-card rounded-xl p-6 grid grid-cols-1 md:grid-cols-5 gap-3"
          >
            <input
              type="text"
              value={gwTitle}
              onChange={(e) => setGwTitle(e.target.value)}
              placeholder="Giveaway title"
              className="md:col-span-2 px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            />
            <input
              type="text"
              value={gwPrize}
              onChange={(e) => setGwPrize(e.target.value)}
              placeholder="Prize"
              className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            />
            <input
              type="number"
              min={1}
              max={20}
              value={gwWinners}
              onChange={(e) => setGwWinners(Number(e.target.value) || 1)}
              className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md font-mono"
              aria-label="Winners count"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer"
            >
              Launch ({gwDays}d)
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {snapshot.giveaways.map((g) => (
              <div key={g.id} className="aonix-card rounded-xl p-5 space-y-2">
                <div className="text-xs text-[#F87171] capitalize">{g.status}</div>
                <div className="text-base font-semibold text-white">{g.title}</div>
                <div className="text-sm text-zinc-300">Prize: {g.prize}</div>
                <div className="text-xs font-mono text-zinc-400">
                  {g.winnersCount} winner(s) · {g.participantsCount} entries
                </div>
              </div>
            ))}
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-zinc-400">
            Default duration (days)
            <input
              type="number"
              min={1}
              max={60}
              value={gwDays}
              onChange={(e) => setGwDays(Math.max(1, Number(e.target.value) || 7))}
              className="w-16 px-2 py-1 bg-[#0D0D10] text-white aonix-hairline rounded font-mono"
            />
          </label>
        </div>
      )}

      {/* Full Modular Ecosystem Matrix */}
      <div className="aonix-card rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">All Per-Server Modules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {MODULE_CATALOG.map((item) => {
            const modState = snapshot.modules.find((m) => m.moduleKey === item.key);
            const active = modState?.enabled ?? false;
            return (
              <button
                key={item.key}
                type="button"
                disabled={busy}
                onClick={() => onToggleModule(item.key, !active, modState?.configJson)}
                className={`p-4 rounded-lg text-left transition-colors cursor-pointer aonix-hairline ${
                  active ? 'bg-[#141418] border-[#DC2626]/50' : 'bg-[#050506] hover:bg-[#141418]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white truncate">{item.name}</span>
                  <span
                    className={`text-[11px] font-mono shrink-0 ${
                      active ? 'text-white' : 'text-zinc-500'
                    }`}
                  >
                    {active ? 'ON' : 'OFF'}
                  </span>
                </div>
                <div className="text-xs text-zinc-400 mt-1 line-clamp-2">{item.description}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
