import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import { AonixBotLogo, AonixIcon } from '../../../packages/icons/src/AonixIcons.tsx';
import type { DashboardSection, GuildSnapshot } from '../../types/aonix.ts';
import { AonixActionButton } from './AonixActionButton.tsx';

interface OverviewPanelProps {
  snapshot: GuildSnapshot;
  onToggleLockdown: (next: boolean) => Promise<void>;
  onRunOneClick: (profile: 'zero-nuke' | 'balanced' | 'creator-hub') => Promise<void>;
  onSyncAuditLogs: () => Promise<void>;
  onSimulateThreat: (
    type: 'anti_nuke' | 'anti_raid' | 'anti_bot' | 'anti_phishing' | 'anti_spam',
    singleSignalOnly: boolean,
  ) => Promise<void>;
  onResolveIncident: (id: number, rollback: boolean) => Promise<void>;
  onJump: (section: DashboardSection) => void;
  busy: boolean;
}

export function OverviewPanel({
  snapshot,
  onToggleLockdown,
  onRunOneClick,
  onSyncAuditLogs,
  onSimulateThreat,
  onResolveIncident,
  onJump,
  busy,
}: OverviewPanelProps) {
  const [simType, setSimType] = useState<'anti_nuke' | 'anti_raid' | 'anti_bot' | 'anti_phishing' | 'anti_spam'>('anti_nuke');
  const [singleOnly, setSingleOnly] = useState(false);

  const openIncidents = snapshot.incidents.filter((i) => i.status !== 'resolved');
  const enabledModules = snapshot.modules.filter((m) => m.enabled).length;
  const score = Math.max(0, Math.min(100, snapshot.guild.securityScore));

  // SVG circular score ring
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);

  const baseCount = Math.max(2, snapshot.incidents.length);
  const chartData = [
    { day: 'Mon', events: 4, contained: 1 },
    { day: 'Tue', events: 7, contained: 2 },
    { day: 'Wed', events: 5, contained: 1 },
    { day: 'Thu', events: 11, contained: 3 },
    { day: 'Fri', events: 6, contained: 2 },
    { day: 'Sat', events: 9, contained: 2 },
    { day: 'Today', events: baseCount * 3, contained: openIncidents.length },
  ];

  const launchers: Array<{
    section: DashboardSection;
    title: string;
    subtitle: string;
    icon: Parameters<typeof AonixIcon>[0]['name'];
    accent: 'red' | 'white';
  }> = [
    {
      section: 'members',
      title: 'Members & Ban Control',
      subtitle: `${(snapshot.directoryMembers ?? []).length} tracked · ${(snapshot.directoryMembers ?? []).filter((m) => m.status === 'banned').length} banned`,
      icon: 'quarantine',
      accent: 'red',
    },
    {
      section: 'server-roles',
      title: 'Roles & Autorole',
      subtitle: `${(snapshot.serverRoles ?? []).length} roles · Auto Human & Bot`,
      icon: 'role-power',
      accent: 'white',
    },
    {
      section: 'anti-nuke',
      title: 'Anti-Nuke Defense',
      subtitle: snapshot.securityConfig.antiNukeEnabled ? 'Active zero-nuke guard' : 'Needs activation',
      icon: 'anti-nuke',
      accent: 'red',
    },
    {
      section: 'server-scan',
      title: 'Security Scan',
      subtitle: '9-point audit & auto-fix',
      icon: 'server-scan',
      accent: 'white',
    },
    {
      section: 'nightmode',
      title: 'Nightmode Shield',
      subtitle: snapshot.securityConfig.nightmodeEnabled ? 'Active off-hours lock' : 'Standing by',
      icon: 'nightmode',
      accent: 'red',
    },
    {
      section: 'temp-vc',
      title: 'Temp VC Studio',
      subtitle: `${snapshot.tempVc?.activeRoomsJson.length ?? 0} live · ${snapshot.tempVc?.bitrateKbps ?? 96} kbps`,
      icon: 'temp-vc',
      accent: 'white',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Flagship Red/Black/White Command Hero */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0A0A0C] shadow-[0_30px_80px_-40px_rgba(220,38,38,0.45)]">
        <img
          src={snapshot.branding?.bannerUrl || snapshot.guild.bannerUrl}
          alt={`${snapshot.guild.name} banner`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-22 grayscale contrast-125"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#050506]/95 via-[#0B0607]/86 to-[#3B070B]/55" />
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-red-500/80 to-transparent" />

        <div className="relative p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-5 min-w-0">
            <div className="flex items-start gap-4">
              <div className="relative shrink-0">
                <div className="absolute -inset-1 rounded-2xl bg-red-600/25 blur-md" />
                <AonixBotLogo
                  src={snapshot.branding?.serverLogoUrl}
                  className="relative w-16 h-16 rounded-xl border-red-500/50"
                />
              </div>
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-300">
                  <span className="text-red-400 font-semibold">{snapshot.guild.plan}</span>
                  <span className="text-zinc-600">/</span>
                  <span className="tabular-nums">{snapshot.guild.memberCount.toLocaleString()} members</span>
                  <span className="text-zinc-600">/</span>
                  <span className="tabular-nums">{snapshot.guild.onlineCount.toLocaleString()} online</span>
                </div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight truncate">
                  {snapshot.guild.name}
                </h1>
                <p className="text-sm text-zinc-300 max-w-xl">
                  {snapshot.guild.description || 'Enterprise anti-nuke & automated Discord defense command center.'}
                </p>
              </div>
            </div>

            {/* Clean Action Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <AonixActionButton
                buttonKey="oneClickSetup"
                buttonConfigs={snapshot.branding?.buttonConfigs}
                disabled={busy}
                onClick={() => onRunOneClick('zero-nuke')}
              />
              <AonixActionButton
                buttonKey="auditSetup"
                buttonConfigs={snapshot.branding?.buttonConfigs}
                disabled={busy}
                onClick={onSyncAuditLogs}
              />
              <AonixActionButton
                buttonKey="lockdown"
                buttonConfigs={snapshot.branding?.buttonConfigs}
                fallbackLabel={snapshot.guild.lockdownActive ? 'Lift Lockdown' : 'Panic Lockdown'}
                disabled={busy}
                onClick={() => onToggleLockdown(!snapshot.guild.lockdownActive)}
              />
              <AonixActionButton
                buttonKey="customize"
                buttonConfigs={snapshot.branding?.buttonConfigs}
                onClick={() => onJump('button-studio')}
              />
            </div>
          </div>

          {/* Right-side Circular Security Posture Gauge */}
          <div className="flex items-center gap-5 bg-black/55 backdrop-blur-md border border-white/10 rounded-xl p-5 shrink-0">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 92 92">
                <circle
                  cx="46"
                  cy="46"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="7"
                />
                <circle
                  cx="46"
                  cy="46"
                  r={radius}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-semibold text-white font-mono tabular-nums leading-none">
                  {score}
                </span>
                <span className="text-[10px] font-mono text-zinc-400 mt-0.5">SCORE</span>
              </div>
            </div>
            <div className="space-y-1.5 min-w-[120px]">
              <div className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                Posture
              </div>
              <div className="text-base font-semibold text-white">
                {snapshot.guild.lockdownActive
                  ? 'Lockdown'
                  : score >= 85
                    ? 'Fortified'
                    : score >= 65
                      ? 'Guarded'
                      : 'At Risk'}
              </div>
              <div className="text-xs text-red-400 font-mono">
                {snapshot.guild.verificationLevel.toUpperCase()} VERIFY
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Strip — Sharp Minimal Red/Black/White */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="aonix-card rounded-xl p-5 space-y-1.5">
          <div className="text-xs text-zinc-400">Active Incidents</div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-3xl font-semibold text-white font-mono tabular-nums">
              {openIncidents.length}
            </div>
            <button
              type="button"
              onClick={() => onJump('security-center')}
              className="text-xs text-red-400 hover:text-white cursor-pointer"
            >
              Inspect
            </button>
          </div>
          <div className="text-[11px] text-zinc-500">Multi-signal triage queue</div>
        </div>

        <div className="aonix-card rounded-xl p-5 space-y-1.5">
          <div className="text-xs text-zinc-400">Moderation Cases</div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-3xl font-semibold text-white font-mono tabular-nums">
              {snapshot.cases.length}
            </div>
            <button
              type="button"
              onClick={() => onJump('moderation')}
              className="text-xs text-red-400 hover:text-white cursor-pointer"
            >
              Ledger
            </button>
          </div>
          <div className="text-[11px] text-zinc-500">Evidence & appeal records</div>
        </div>

        <div className="aonix-card rounded-xl p-5 space-y-1.5">
          <div className="text-xs text-zinc-400">Enabled Modules</div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-3xl font-semibold text-white font-mono tabular-nums">
              {enabledModules}
              <span className="text-sm text-zinc-500 font-normal">/{snapshot.modules.length}</span>
            </div>
            <span className="text-[11px] font-mono text-zinc-300">
              {snapshot.whitelistBots.length} bots
            </span>
          </div>
          <div className="text-[11px] text-zinc-500">Isolated tenant settings</div>
        </div>

        <div className="aonix-card rounded-xl p-5 space-y-1.5">
          <div className="text-xs text-zinc-400">Audit Channels</div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-3xl font-semibold text-white font-mono tabular-nums">
              {(snapshot.branding?.auditChannels ?? []).filter((c) => c.enabled).length}
              <span className="text-sm text-zinc-500 font-normal">/6</span>
            </div>
            <button
              type="button"
              onClick={() => onJump('logging')}
              className="text-xs text-red-400 hover:text-white cursor-pointer"
            >
              Configure
            </button>
          </div>
          <div className="text-[11px] text-zinc-500">Autologs webhook suite</div>
        </div>
      </div>

      {/* Unified Premium Command Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {launchers.map((item) => (
          <button
            key={item.section}
            type="button"
            onClick={() => onJump(item.section)}
            className="group aonix-card aonix-card-hover rounded-xl p-4 text-left flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                  item.accent === 'red'
                    ? 'bg-red-600/12 border-red-500/35 text-red-400 group-hover:bg-red-600 group-hover:text-white'
                    : 'bg-white/[0.05] border-white/15 text-white group-hover:border-red-500/40'
                }`}
              >
                <AonixIcon name={item.icon} className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                <div className="text-xs text-zinc-400 truncate mt-0.5">{item.subtitle}</div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-red-400 transition-colors shrink-0" />
          </button>
        ))}
      </div>

      {/* Main Split: Crimson Area Chart + Signal Policy Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 aonix-card rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">Threat Signal Activity</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Correlated signal volume vs. contained events for this guild
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono text-zinc-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-red-500 rounded-full" />
                Signals
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-white rounded-full" />
                Contained
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="aonixCrimsonGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EF4444" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D0D10',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="events"
                  name="Signals"
                  stroke="#EF4444"
                  strokeWidth={2.2}
                  fill="url(#aonixCrimsonGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="contained"
                  name="Contained"
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Real Signal Evaluator */}
        <div className="aonix-card rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">Test Signal Policy</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Simulate a threat vector against the live backend engine to confirm multi-signal containment.
              </p>
            </div>
            <div className="space-y-3.5">
              <label className="block text-xs text-zinc-400">
                Defense vector
                <select
                  value={simType}
                  onChange={(e) => setSimType(e.target.value as typeof simType)}
                  className="mt-1.5 w-full px-3 py-2.5 text-sm bg-[#050506] text-white border border-white/10 rounded-lg focus:outline-none focus:border-red-500"
                >
                  <option value="anti_nuke">Anti-Nuke burst</option>
                  <option value="anti_raid">Anti-Raid join spike</option>
                  <option value="anti_bot">Unauthorized bot add</option>
                  <option value="anti_phishing">Phishing domain lure</option>
                  <option value="anti_spam">Flood & mention spam</option>
                </select>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={singleOnly}
                  onChange={(e) => setSingleOnly(e.target.checked)}
                  className="accent-red-600 w-4 h-4 rounded"
                />
                Send single unverified signal only
              </label>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => onSimulateThreat(simType, singleOnly)}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white aonix-btn-crimson disabled:opacity-60 rounded-lg transition-all cursor-pointer"
          >
            Evaluate Event
          </button>
        </div>
      </div>

      {/* Recent Incidents & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="aonix-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Recent Security Incidents</h2>
            <button
              type="button"
              onClick={() => onJump('security-center')}
              className="text-xs text-red-400 hover:text-white cursor-pointer"
            >
              View all
            </button>
          </div>
          {snapshot.incidents.length === 0 ? (
            <p className="text-sm text-zinc-400 py-4">No incidents recorded for this server yet.</p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {snapshot.incidents.slice(0, 4).map((inc) => (
                <div key={inc.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
                      <span className="text-white">{inc.incidentCode}</span>
                      <span className="text-zinc-700">·</span>
                      <span className={inc.severity === 'critical' ? 'text-red-400' : 'text-zinc-300'}>
                        {inc.severity}
                      </span>
                      <span className="text-zinc-700">·</span>
                      <span>{inc.status}</span>
                    </div>
                    <div className="text-sm text-zinc-200 truncate">{inc.title}</div>
                  </div>
                  {inc.status !== 'resolved' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onResolveIncident(inc.id, inc.rollbackAvailable)}
                      className="text-xs font-medium text-red-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {inc.rollbackAvailable ? 'Rollback & Resolve' : 'Resolve'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="aonix-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Latest Audit Trail</h2>
            <button
              type="button"
              onClick={() => onJump('audit-history')}
              className="text-xs text-red-400 hover:text-white cursor-pointer"
            >
              Full history
            </button>
          </div>
          {snapshot.auditLogs.length === 0 ? (
            <p className="text-sm text-zinc-400 py-4">No audit entries logged yet.</p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {snapshot.auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm text-zinc-100 truncate">{log.action}</div>
                    <div className="text-xs text-zinc-400 truncate mt-0.5">{log.details}</div>
                  </div>
                  <div className="text-xs text-zinc-500 font-mono whitespace-nowrap shrink-0">
                    {log.category}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
