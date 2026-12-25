import React, { useCallback, useEffect, useState } from 'react';
import { ChevronDown, LogOut, Menu, Plus, X } from 'lucide-react';
import { AonixBotLogo, AonixIcon, type AonixIconName } from '../../packages/icons/src/AonixIcons.tsx';
import { authFetch } from '../lib/firebase.ts';
import type {
  AuditChannelConfig,
  CustomBranding,
  DashboardSection,
  GuildSnapshot,
  GuildSummary,
  RolePowerItem,
  SecurityConfig,
  TempVcConfig,
} from '../types/aonix.ts';
import type { PlanTier } from '../../packages/shared/src/plans.ts';
import { OverviewPanel } from './dashboard/OverviewPanel.tsx';
import { SecurityPanels } from './dashboard/SecurityPanels.tsx';
import { ModerationPanel } from './dashboard/ModerationPanel.tsx';
import { MusicPanel } from './dashboard/MusicPanel.tsx';
import { BrandingPanel } from './dashboard/BrandingPanel.tsx';
import { PremiumPanel } from './dashboard/PremiumPanel.tsx';
import { ModulesPanel } from './dashboard/ModulesPanel.tsx';
import { OneClickSetupPanel } from './dashboard/OneClickSetupPanel.tsx';
import { RolePowersPanel } from './dashboard/RolePowersPanel.tsx';
import { TempVcPanel } from './dashboard/TempVcPanel.tsx';
import { ButtonStudioPanel } from './dashboard/ButtonStudioPanel.tsx';
import { XieronSuitePanel } from './dashboard/XieronSuitePanel.tsx';
import { MembersAndRolesPanel } from './dashboard/MembersAndRolesPanel.tsx';

interface DashboardAppProps {
  userEmail: string;
  onExitToSite: () => void;
  onSignOut: () => Promise<void>;
}

const SIDEBAR_GROUPS: Array<{
  title: string;
  items: Array<{ id: DashboardSection; label: string; icon: AonixIconName }>;
}> = [
  {
    title: 'Server',
    items: [
      { id: 'overview', label: 'Overview', icon: 'brand' },
      { id: 'members', label: 'Members & Ban', icon: 'quarantine' },
      { id: 'server-roles', label: 'Roles & Autorole', icon: 'role-power' },
      { id: 'one-click-setup', label: '1-Click Setup', icon: 'one-click' },
    ],
  },
  {
    title: 'Anti-Nuke & Security',
    items: [
      { id: 'anti-nuke', label: 'Anti-Nuke', icon: 'anti-nuke' },
      { id: 'server-scan', label: 'Server Security Scan', icon: 'server-scan' },
      { id: 'nightmode', label: 'Nightmode Shield', icon: 'nightmode' },
      { id: 'extra-owners', label: 'Extra Owners & WL', icon: 'extra-owner' },
      { id: 'anti-raid', label: 'Anti-Raid', icon: 'anti-raid' },
      { id: 'anti-spam', label: 'Anti-Spam', icon: 'anti-spam' },
      { id: 'anti-phishing', label: 'Anti-Phishing', icon: 'anti-phishing' },
      { id: 'security-center', label: 'Incidents & Bot WL', icon: 'shield' },
    ],
  },
  {
    title: 'Moderation & Powers',
    items: [
      { id: 'moderation', label: 'Ban & Case Ledger', icon: 'mod-case' },
      { id: 'role-powers', label: 'Role Power Limits', icon: 'lockdown' },
      { id: 'auto-mod', label: 'Auto Moderation', icon: 'warn' },
    ],
  },
  {
    title: 'Voice & Community',
    items: [
      { id: 'temp-vc', label: 'Temp VC Studio', icon: 'temp-vc' },
      { id: 'music', label: 'Music', icon: 'audio-wave' },
      { id: 'welcome', label: 'Welcome System', icon: 'tenant' },
      { id: 'auto-role', label: 'Autorole & Autonick', icon: 'status-nominal' },
      { id: 'auto-responder', label: 'Auto-Responder', icon: 'anti-spam' },
      { id: 'custom-roles', label: 'Custom Roles', icon: 'role-power' },
      { id: 'reaction-roles', label: 'Reaction Roles', icon: 'queue' },
      { id: 'tickets', label: 'Tickets', icon: 'ticket' },
      { id: 'giveaways', label: 'Giveaways', icon: 'premium' },
      { id: 'leveling', label: 'Leveling System', icon: 'status-alert' },
      { id: 'economy', label: 'Economy', icon: 'ultimate' },
    ],
  },
  {
    title: 'System & Design',
    items: [
      { id: 'commands', label: 'Command Hub', icon: 'command-hub' },
      { id: 'button-studio', label: 'Button & Logo Studio', icon: 'customize' },
      { id: 'branding', label: 'Custom Branding', icon: 'branding' },
      { id: 'logging', label: 'Autologs Setup', icon: 'audit-bolt' },
      { id: 'premium', label: 'Premium', icon: 'premium' },
      { id: 'integrations', label: 'Integrations', icon: 'tenant' },
      { id: 'bot-settings', label: 'Bot Settings', icon: 'anti-bot' },
      { id: 'audit-history', label: 'Audit History', icon: 'rollback' },
    ],
  },
];

export function DashboardApp({ userEmail, onExitToSite, onSignOut }: DashboardAppProps) {
  const [guilds, setGuilds] = useState<GuildSummary[]>([]);
  const [activeGuildId, setActiveGuildId] = useState<string>('');
  const [snapshot, setSnapshot] = useState<GuildSnapshot | null>(null);
  const [section, setSection] = useState<DashboardSection>('overview');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNewGuild, setShowNewGuild] = useState(false);
  const [newGuildName, setNewGuildName] = useState('');
  const [newGuildDesc, setNewGuildDesc] = useState('');
  const [newGuildOpenMenu, setNewGuildOpenMenu] = useState(false);

  const notify = useCallback((text: string, kind: 'ok' | 'error' = 'ok') => {
    setToast({ text, kind });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadSnapshot = useCallback(
    async (guildId: string) => {
      if (!guildId) return;
      try {
        const res = await authFetch(`/api/guilds/${guildId}/snapshot`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load server.');
        setSnapshot(data);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to load server state.', 'error');
      }
    },
    [notify],
  );

  // Initial auth sync & multi-tenant guild bootstrap
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await authFetch('/api/auth/sync', { method: 'POST' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Unable to synchronize workspace.');
        if (!active) return;
        const list = (data.guilds ?? []) as GuildSummary[];
        setGuilds(list);
        if (list[0]) {
          setActiveGuildId(list[0].guildId);
          await loadSnapshot(list[0].guildId);
        }
      } catch (err) {
        if (active) {
          notify(err instanceof Error ? err.message : 'Connection failed.', 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadSnapshot, notify]);

  // WebSocket live updates per guild
  useEffect(() => {
    if (!activeGuildId) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'subscribe', guildId: activeGuildId }));
    };
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as { guildId?: string; event?: string };
        if (msg.guildId === activeGuildId && msg.event) {
          loadSnapshot(activeGuildId);
        }
      } catch {
        // Ignore malformed frame
      }
    };
    return () => {
      ws.close();
    };
  }, [activeGuildId, loadSnapshot]);

  const selectGuild = async (guildId: string) => {
    setNewGuildOpenMenu(false);
    setActiveGuildId(guildId);
    setLoading(true);
    await loadSnapshot(guildId);
    setLoading(false);
  };

  const mutate = async (path: string, method: string, body: unknown, successMsg: string) => {
    if (!activeGuildId) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/guilds/${activeGuildId}${path}`, {
        method,
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Operation failed.');
      await loadSnapshot(activeGuildId);
      const listRes = await authFetch('/api/guilds');
      if (listRes.ok) {
        const listData = await listRes.json();
        setGuilds(listData.guilds ?? []);
      }
      notify(successMsg, 'ok');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Request failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuildName.trim()) return;
    setBusy(true);
    try {
      const res = await authFetch('/api/guilds', {
        method: 'POST',
        body: JSON.stringify({
          name: newGuildName.trim(),
          description: newGuildDesc.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add server.');
      const nextId = data.snapshot.guild.guildId as string;
      const listRes = await authFetch('/api/guilds');
      if (listRes.ok) {
        const listData = await listRes.json();
        setGuilds(listData.guilds ?? []);
      }
      setActiveGuildId(nextId);
      setSnapshot(data.snapshot);
      setShowNewGuild(false);
      setNewGuildName('');
      setNewGuildDesc('');
      notify('New isolated server added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add server.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const activeLabel =
    SIDEBAR_GROUPS.flatMap((g) => g.items).find((i) => i.id === section)?.label ?? 'Overview';

  return (
    <div className="min-h-screen bg-[#050506] text-zinc-100 flex">
      {/* Desktop Sidebar — Obsidian Carbon with Crimson Highlights */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[268px] bg-[#08080A] border-r border-white/[0.07] flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-white/[0.07] flex items-center justify-between">
          <button
            type="button"
            onClick={onExitToSite}
            className="flex items-center gap-3 text-white font-semibold tracking-tight cursor-pointer"
            style={{ fontFamily: 'Outfit, system-ui, sans-serif' }}
          >
            <div className="relative">
              <div className="absolute -inset-0.5 rounded-lg bg-red-600/30 blur-sm" />
              <AonixBotLogo
                src={snapshot?.branding?.serverLogoUrl}
                className="relative w-8 h-8 rounded-lg border-red-500/45"
              />
            </div>
            <div className="flex flex-col items-start leading-none">
              <span className="text-[15px] tracking-tight text-white">AONIX CORE</span>
              <span className="text-[10px] font-mono text-red-400 tracking-widest mt-0.5">
                CRIMSON EDITION
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Guild Switcher */}
        <div className="p-3 border-b border-white/[0.06] relative">
          <button
            type="button"
            onClick={() => setNewGuildOpenMenu((prev) => !prev)}
            className="w-full px-3 py-2.5 rounded-xl bg-[#101014] border border-white/[0.09] hover:border-red-500/45 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-red-400 truncate uppercase tracking-wide">
                {snapshot?.guild.plan ?? 'Server'} Tenant
              </div>
              <div className="text-sm font-semibold text-white truncate">
                {snapshot?.guild.name ?? 'Select Server'}
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
          </button>

          {newGuildOpenMenu && (
            <div className="absolute left-3 right-3 top-[4.6rem] z-50 bg-[#101014] border border-white/12 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] py-1.5 space-y-0.5">
              {guilds.map((g) => (
                <button
                  key={g.guildId}
                  type="button"
                  onClick={() => selectGuild(g.guildId)}
                  className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between gap-2 cursor-pointer ${
                    g.guildId === activeGuildId
                      ? 'bg-red-600/20 text-white'
                      : 'text-zinc-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="truncate">{g.name}</span>
                  <span className="text-[11px] font-mono text-zinc-400 shrink-0">{g.plan}</span>
                </button>
              ))}
              <div className="border-t border-white/[0.07] pt-1 mt-1 px-1">
                <button
                  type="button"
                  onClick={() => {
                    setNewGuildOpenMenu(false);
                    setShowNewGuild(true);
                  }}
                  className="w-full px-2.5 py-2 text-left text-xs font-medium text-red-400 hover:bg-white/[0.05] rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Connect New Server
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-3 text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500">
                {group.title}
              </div>
              {group.items.map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-lg text-[13px] flex items-center gap-2.5 transition-all cursor-pointer ${
                      active
                        ? 'aonix-btn-crimson text-white font-semibold'
                        : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <AonixIcon
                      name={item.icon}
                      className="w-4 h-4 shrink-0"
                      color={active ? '#FFFFFF' : 'currentColor'}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/[0.07] space-y-2 bg-black/30">
          <div className="px-3 text-xs text-zinc-400 truncate font-mono">{userEmail}</div>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full px-3 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-[268px] flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#050506]/85 backdrop-blur-xl border-b border-white/[0.07] px-5 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-zinc-300 hover:text-white cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-zinc-500 truncate flex items-center gap-2">
              <span className="hidden sm:inline text-zinc-400 truncate">
                {snapshot?.guild.name ?? 'Workspace'}
              </span>
              <span className="hidden sm:inline text-zinc-700">/</span>
              <span className="text-white font-semibold truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {snapshot && (
              <>
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0E0E11] border border-white/[0.08] text-xs font-mono">
                  <span className="text-zinc-400">SCORE</span>
                  <span className="text-white font-semibold tabular-nums">
                    {snapshot.guild.securityScore}
                  </span>
                  <span className="text-red-500">/100</span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    mutate(
                      '/lockdown',
                      'POST',
                      { active: !snapshot.guild.lockdownActive },
                      !snapshot.guild.lockdownActive ? 'Lockdown activated.' : 'Lockdown lifted.',
                    )
                  }
                  className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    snapshot.guild.lockdownActive
                      ? 'bg-red-600 text-white'
                      : 'bg-white/[0.04] hover:bg-red-600/20 border border-white/10 hover:border-red-500/50 text-white'
                  }`}
                >
                  <AonixIcon name="lockdown" className="w-3.5 h-3.5" />
                  <span>{snapshot.guild.lockdownActive ? 'Lift Lockdown' : 'Lockdown'}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onExitToSite}
              className="text-xs font-medium text-zinc-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Public Site
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8 max-w-6xl w-full mx-auto">
          {loading || !snapshot ? (
            <div className="space-y-4">
              <div className="h-52 rounded-2xl bg-[#0D0D10] animate-pulse border border-white/[0.06]" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-28 rounded-xl bg-[#0D0D10] animate-pulse border border-white/[0.06]" />
                ))}
              </div>
            </div>
          ) : (
            <>
              {section === 'overview' && (
                <OverviewPanel
                  snapshot={snapshot}
                  busy={busy}
                  onToggleLockdown={(active) =>
                    mutate('/lockdown', 'POST', { active }, active ? 'Lockdown activated.' : 'Lockdown lifted.')
                  }
                  onRunOneClick={(profile) =>
                    mutate('/one-click-setup', 'POST', { profile }, `1-Click ${profile} setup complete.`)
                  }
                  onSyncAuditLogs={() =>
                    mutate('/audit-setup', 'POST', {}, 'All 6 audit log channels synced.')
                  }
                  onSimulateThreat={(type, singleSignalOnly) =>
                    mutate('/simulate-threat', 'POST', { type, singleSignalOnly }, 'Signal policy evaluated.')
                  }
                  onResolveIncident={(id, rollback) =>
                    mutate(`/incidents/${id}/resolve`, 'POST', { rollback }, 'Incident resolved.')
                  }
                  onJump={setSection}
                />
              )}

              {(section === 'members' || section === 'server-roles') && (
                <MembersAndRolesPanel
                  section={section}
                  snapshot={snapshot}
                  busy={busy}
                  onAddMember={(payload) =>
                    mutate('/members', 'POST', payload, `${payload.username} synced to directory.`)
                  }
                  onMemberAction={(memberId, action, reason, duration) =>
                    mutate(
                      `/members/${memberId}/action`,
                      'POST',
                      { action, reason, duration },
                      `Action ${action.toUpperCase()} completed.`,
                    )
                  }
                  onUpdateMemberRoles={(memberId, rolesJson) =>
                    mutate(`/members/${memberId}/roles`, 'PATCH', { rolesJson }, 'Member roles updated.')
                  }
                  onCreateRole={(payload) =>
                    mutate('/server-roles', 'POST', payload, `Role @${payload.roleName} created.`)
                  }
                  onUpdateRole={(roleId, patch) =>
                    mutate(`/server-roles/${roleId}`, 'PATCH', patch, 'Role settings updated.')
                  }
                  onDeleteRole={(roleId) =>
                    mutate(`/server-roles/${roleId}`, 'DELETE', {}, 'Role deleted.')
                  }
                />
              )}

              {section === 'one-click-setup' && (
                <OneClickSetupPanel
                  snapshot={snapshot}
                  busy={busy}
                  onRunOneClick={(profile) =>
                    mutate('/one-click-setup', 'POST', { profile }, `1-Click ${profile} setup complete.`)
                  }
                  onSyncAuditLogs={() =>
                    mutate('/audit-setup', 'POST', {}, 'All 6 audit log channels synced.')
                  }
                  onJump={setSection}
                />
              )}

              {section === 'role-powers' && (
                <RolePowersPanel
                  snapshot={snapshot}
                  busy={busy}
                  onCreateRole={(payload: Partial<RolePowerItem> & { roleName: string }) =>
                    mutate('/role-powers', 'POST', payload, `Role ${payload.roleName} saved.`)
                  }
                  onUpdateRole={(id, patch) =>
                    mutate(`/role-powers/${id}`, 'PATCH', patch, 'Role power updated.')
                  }
                  onDeleteRole={(id) =>
                    mutate(`/role-powers/${id}`, 'DELETE', {}, 'Role removed.')
                  }
                  onApplyPreset={(preset) =>
                    mutate('/role-powers/preset', 'POST', { preset }, `Applied ${preset} role preset.`)
                  }
                  onJump={setSection}
                />
              )}

              {section === 'temp-vc' && (
                <TempVcPanel
                  snapshot={snapshot}
                  busy={busy}
                  onSaveTempVc={(patch: Partial<TempVcConfig>) =>
                    mutate('/temp-vc', 'PATCH', patch, 'Temp VC settings saved.')
                  }
                  onSpawnRoom={(payload) =>
                    mutate('/temp-vc/rooms', 'POST', payload, 'Temporary voice room spawned.')
                  }
                  onUpdateRoom={(roomId, patch) =>
                    mutate(`/temp-vc/rooms/${roomId}`, 'PATCH', patch, 'Voice room updated.')
                  }
                  onDeleteRoom={(roomId) =>
                    mutate(`/temp-vc/rooms/${roomId}`, 'DELETE', {}, 'Voice room closed.')
                  }
                  onJump={setSection}
                />
              )}

              {section === 'button-studio' && (
                <ButtonStudioPanel
                  snapshot={snapshot}
                  busy={busy}
                  onSaveBranding={(patch: Partial<CustomBranding>) =>
                    mutate('/branding', 'PATCH', patch, 'Custom button logos and labels saved.')
                  }
                />
              )}

              {['server-scan', 'nightmode', 'extra-owners', 'commands'].includes(section) && (
                <XieronSuitePanel
                  section={section}
                  snapshot={snapshot}
                  busy={busy}
                  onToggleNightmode={(payload) =>
                    mutate(
                      '/nightmode',
                      'POST',
                      payload,
                      payload.enabled ? 'Nightmode shield activated.' : 'Nightmode settings saved.',
                    )
                  }
                  onAddExtraOwner={(userId, tag) =>
                    mutate('/extra-owners', 'POST', { userId, tag }, `Added ${tag} as Extra Owner.`)
                  }
                  onRemoveExtraOwner={(userId) =>
                    mutate(`/extra-owners/${userId}`, 'DELETE', {}, 'Extra Owner removed.')
                  }
                  onAddWhitelistUser={(userId, tag, exemptEvents) =>
                    mutate(
                      '/whitelist-users',
                      'POST',
                      { userId, tag, exemptEvents },
                      `Whitelisted ${tag}.`,
                    )
                  }
                  onRemoveWhitelistUser={(userId) =>
                    mutate(`/whitelist-users/${userId}`, 'DELETE', {}, 'User removed from whitelist.')
                  }
                  onRunOneClick={(profile) =>
                    mutate('/one-click-setup', 'POST', { profile }, `1-Click ${profile} setup complete.`)
                  }
                  onJump={setSection}
                />
              )}

              {['security-center', 'anti-nuke', 'anti-raid', 'anti-spam', 'anti-phishing'].includes(
                section,
              ) && (
                <SecurityPanels
                  section={section}
                  snapshot={snapshot}
                  busy={busy}
                  onSaveSecurity={(patch: Partial<SecurityConfig>) =>
                    mutate('/security', 'PATCH', patch, 'Security policy saved.')
                  }
                  onResolveIncident={(id, rollback) =>
                    mutate(`/incidents/${id}/resolve`, 'POST', { rollback }, 'Incident resolved.')
                  }
                  onAddBot={(botId, botName, permissionsSummary) =>
                    mutate('/bots', 'POST', { botId, botName, permissionsSummary }, 'Bot added to whitelist.')
                  }
                  onDeleteBot={(id) => mutate(`/bots/${id}`, 'DELETE', {}, 'Bot removed from whitelist.')}
                />
              )}

              {section === 'moderation' && (
                <ModerationPanel
                  snapshot={snapshot}
                  busy={busy}
                  onCreateCase={(payload) =>
                    mutate('/moderation/cases', 'POST', payload, 'Moderation case recorded.')
                  }
                  onUpdateAppeal={(caseId, appealStatus) =>
                    mutate(`/moderation/cases/${caseId}`, 'PATCH', { appealStatus }, 'Appeal updated.')
                  }
                />
              )}

              {section === 'music' && (
                <MusicPanel
                  snapshot={snapshot}
                  busy={busy}
                  onMusicAction={(payload) => mutate('/music', 'PATCH', payload, 'Audio updated.')}
                />
              )}

              {section === 'branding' && (
                <BrandingPanel
                  snapshot={snapshot}
                  busy={busy}
                  onSaveBranding={(patch: Partial<CustomBranding>) =>
                    mutate('/branding', 'PATCH', patch, 'Server branding saved.')
                  }
                />
              )}

              {section === 'premium' && (
                <PremiumPanel
                  snapshot={snapshot}
                  busy={busy}
                  onUpdateSubscription={(payload: {
                    plan?: PlanTier;
                    billingCycle?: 'monthly' | 'annual';
                    cancelAtPeriodEnd?: boolean;
                  }) => mutate('/subscription', 'POST', payload, 'Subscription updated for this server.')}
                />
              )}

              {[
                'auto-mod',
                'welcome',
                'auto-role',
                'auto-responder',
                'custom-roles',
                'reaction-roles',
                'tickets',
                'giveaways',
                'leveling',
                'economy',
                'logging',
                'integrations',
                'bot-settings',
                'audit-history',
              ].includes(section) && (
                <ModulesPanel
                  section={section}
                  snapshot={snapshot}
                  busy={busy}
                  onToggleModule={(key, enabled, configJson) =>
                    mutate(`/modules/${key}`, 'PATCH', { enabled, configJson }, `${key} updated.`)
                  }
                  onCreateTicket={(category, subject) =>
                    mutate('/tickets', 'POST', { category, subject }, 'Ticket created.')
                  }
                  onUpdateTicket={(id, status) =>
                    mutate(`/tickets/${id}`, 'PATCH', { status }, 'Ticket status updated.')
                  }
                  onCreateGiveaway={(payload) =>
                    mutate('/giveaways', 'POST', payload, 'Giveaway launched.')
                  }
                  onSyncAuditLogs={(channels?: AuditChannelConfig[]) =>
                    mutate('/audit-setup', 'POST', { channels }, 'Audit log channels synced.')
                  }
                  onCreateAutomationRule={(payload) =>
                    mutate('/automation-rules', 'POST', payload, 'Automation rule saved.')
                  }
                  onToggleAutomationRule={(id, enabled) =>
                    mutate(`/automation-rules/${id}`, 'PATCH', { enabled }, 'Rule status updated.')
                  }
                  onDeleteAutomationRule={(id) =>
                    mutate(`/automation-rules/${id}`, 'DELETE', {}, 'Rule deleted.')
                  }
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Add Server Modal */}
      {showNewGuild && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateGuild}
            className="w-full max-w-md aonix-card rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-white">Connect Discord Server</h2>
            <p className="text-xs text-zinc-400">
              Creates an isolated tenant configuration in PostgreSQL with default least-privilege settings.
            </p>
            <input
              type="text"
              required
              value={newGuildName}
              onChange={(e) => setNewGuildName(e.target.value)}
              placeholder="Server name"
              className="w-full px-3.5 py-2.5 text-sm bg-[#050506] text-white border border-white/10 focus:border-red-500 rounded-lg focus:outline-none"
            />
            <input
              type="text"
              value={newGuildDesc}
              onChange={(e) => setNewGuildDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="w-full px-3.5 py-2.5 text-sm bg-[#050506] text-white border border-white/10 focus:border-red-500 rounded-lg focus:outline-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewGuild(false)}
                className="px-4 py-2 text-sm text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-sm font-semibold text-white aonix-btn-crimson rounded-lg cursor-pointer"
              >
                Create Server
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl text-sm font-medium shadow-[0_20px_50px_rgba(0,0,0,0.85)] border backdrop-blur-md ${
            toast.kind === 'error'
              ? 'bg-red-950/95 border-red-500/50 text-red-100'
              : 'bg-[#0F0F12]/95 border-red-500/45 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
