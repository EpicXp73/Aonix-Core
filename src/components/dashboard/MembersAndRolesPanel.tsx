import React, { useState } from 'react';
import { Ban, Check, Plus, ShieldAlert, Trash2, UserCheck, UserPlus, UserX, X } from 'lucide-react';
import { AonixIcon } from '../../../packages/icons/src/AonixIcons.tsx';
import type {
  DashboardSection,
  DirectoryMemberItem,
  GuildSnapshot,
} from '../../types/aonix.ts';

interface MembersAndRolesPanelProps {
  section: DashboardSection;
  snapshot: GuildSnapshot;
  busy: boolean;
  onAddMember: (payload: {
    discordId: string;
    username: string;
    displayName: string;
    isBot: boolean;
    rolesJson: string[];
  }) => Promise<void>;
  onMemberAction: (
    memberId: number,
    action: 'ban' | 'unban' | 'kick' | 'timeout' | 'warn' | 'quarantine' | 'restore',
    reason: string,
    duration?: string,
  ) => Promise<void>;
  onUpdateMemberRoles: (memberId: number, rolesJson: string[]) => Promise<void>;
  onCreateRole: (payload: {
    roleName: string;
    colorHex: string;
    position: number;
    isStaff: boolean;
    permissionsSummary: string;
  }) => Promise<void>;
  onUpdateRole: (
    roleId: number,
    patch: { isAutoHuman?: boolean; isAutoBot?: boolean; isStaff?: boolean },
  ) => Promise<void>;
  onDeleteRole: (roleId: number) => Promise<void>;
}

export function MembersAndRolesPanel({
  section,
  snapshot,
  busy,
  onAddMember,
  onMemberAction,
  onUpdateMemberRoles,
  onCreateRole,
  onUpdateRole,
  onDeleteRole,
}: MembersAndRolesPanelProps) {
  const members = snapshot.directoryMembers ?? [];
  const roles = snapshot.serverRoles ?? [];

  // Members state
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'humans' | 'bots' | 'online' | 'banned' | 'quarantined' | 'timed_out'>('all');
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newIsBot, setNewIsBot] = useState(false);
  const [actionReason, setActionReason] = useState('Violated server security policy');
  const [editingMember, setEditingMember] = useState<DirectoryMemberItem | null>(null);
  const [roleDraft, setRoleDraft] = useState<string[]>([]);

  // Roles state
  const [roleName, setRoleName] = useState('');
  const [roleColor, setRoleColor] = useState('#DC2626');
  const [rolePos, setRolePos] = useState(35);
  const [rolePerms, setRolePerms] = useState('Read Messages, Send Messages, Voice');
  const [roleIsStaff, setRoleIsStaff] = useState(false);

  if (section === 'server-roles') {
    const autoHuman = roles.find((r) => r.isAutoHuman);
    const autoBot = roles.find((r) => r.isAutoBot);

    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="text-xs font-mono text-red-400 uppercase tracking-wider">
            Server Roles & Autorole
          </div>
          <h1 className="text-2xl font-semibold text-white">Roles & Automatic Join Assignment</h1>
          <p className="text-sm text-zinc-400 max-w-2xl">
            Inspect every role in {snapshot.guild.name}, see member distribution, create new roles, and assign Human or Bot autoroles in one click.
          </p>
        </div>

        {/* Active Autorole Summary Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="aonix-card rounded-xl p-5 flex items-center justify-between gap-4 border-red-500/25">
            <div className="space-y-1">
              <div className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                Human Join Autorole
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: autoHuman?.colorHex ?? '#FFFFFF' }}
                />
                <span className="text-lg font-semibold text-white">
                  {autoHuman ? `@${autoHuman.roleName}` : 'Not Assigned'}
                </span>
              </div>
            </div>
            <select
              value={autoHuman?.id ?? ''}
              disabled={busy}
              onChange={(e) => {
                const id = Number(e.target.value);
                if (id) onUpdateRole(id, { isAutoHuman: true });
              }}
              className="px-3 py-2 text-xs bg-[#050506] text-white border border-white/15 rounded-lg focus:border-red-500 focus:outline-none"
            >
              <option value="">Select role...</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  @{r.roleName}
                </option>
              ))}
            </select>
          </div>

          <div className="aonix-card rounded-xl p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                Bot Join Autorole
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: autoBot?.colorHex ?? '#A1A1AA' }}
                />
                <span className="text-lg font-semibold text-white">
                  {autoBot ? `@${autoBot.roleName}` : 'Not Assigned'}
                </span>
              </div>
            </div>
            <select
              value={autoBot?.id ?? ''}
              disabled={busy}
              onChange={(e) => {
                const id = Number(e.target.value);
                if (id) onUpdateRole(id, { isAutoBot: true });
              }}
              className="px-3 py-2 text-xs bg-[#050506] text-white border border-white/15 rounded-lg focus:border-red-500 focus:outline-none"
            >
              <option value="">Select role...</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  @{r.roleName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Create New Server Role */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!roleName.trim()) return;
            await onCreateRole({
              roleName: roleName.trim(),
              colorHex: roleColor,
              position: rolePos,
              isStaff: roleIsStaff,
              permissionsSummary: rolePerms.trim() || 'Read Messages, Send Messages',
            });
            setRoleName('');
          }}
          className="aonix-card rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-white">Create New Server Role</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              required
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Role name (e.g. Elite Guard)"
              className="px-3 py-2.5 text-sm bg-[#050506] text-white border border-white/10 rounded-lg focus:border-red-500 focus:outline-none lg:col-span-2"
            />
            <input
              type="text"
              value={rolePerms}
              onChange={(e) => setRolePerms(e.target.value)}
              placeholder="Permissions summary"
              className="px-3 py-2.5 text-sm bg-[#050506] text-white border border-white/10 rounded-lg focus:border-red-500 focus:outline-none"
            />
            <input
              type="number"
              min={1}
              max={100}
              value={rolePos}
              onChange={(e) => setRolePos(Number(e.target.value) || 25)}
              placeholder="Rank"
              className="px-3 py-2.5 text-sm font-mono bg-[#050506] text-white border border-white/10 rounded-lg focus:border-red-500 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={roleColor}
                onChange={(e) => setRoleColor(e.target.value)}
                className="w-11 h-10 bg-[#050506] border border-white/10 rounded-lg cursor-pointer p-1"
                aria-label="Role color"
              />
              <button
                type="submit"
                disabled={busy}
                className="flex-1 h-10 px-4 text-xs font-semibold text-white aonix-btn-crimson rounded-lg flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Role
              </button>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={roleIsStaff}
              onChange={(e) => setRoleIsStaff(e.target.checked)}
              className="accent-red-600 w-4 h-4"
            />
            Mark as Staff / Privileged Role (monitored by Anti-Nuke)
          </label>
        </form>

        {/* Roles Directory Table */}
        <div className="aonix-card rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] text-xs text-zinc-400">
              <tr>
                <th className="py-3.5 px-5 font-medium">Role</th>
                <th className="py-3.5 px-5 font-medium">Rank</th>
                <th className="py-3.5 px-5 font-medium">Members</th>
                <th className="py-3.5 px-5 font-medium">Permissions</th>
                <th className="py-3.5 px-5 font-medium text-right">Autorole & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {roles.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.025]">
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                        style={{ backgroundColor: r.colorHex }}
                      />
                      <span className="font-semibold text-white">@{r.roleName}</span>
                      {r.isStaff && (
                        <span className="text-[10px] font-mono text-red-400 border border-red-500/30 bg-red-600/10 px-1.5 py-0.5 rounded">
                          STAFF
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-5 text-xs font-mono text-zinc-400 tabular-nums">
                    #{r.position}
                  </td>
                  <td className="py-3.5 px-5 text-xs font-mono text-white tabular-nums">
                    {r.memberCount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-5 text-xs text-zinc-400 max-w-xs truncate">
                    {r.permissionsSummary}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onUpdateRole(r.id, { isAutoHuman: !r.isAutoHuman })}
                        className={`px-2.5 py-1 text-[11px] font-mono rounded border cursor-pointer transition-colors ${
                          r.isAutoHuman
                            ? 'bg-red-600 border-red-400/50 text-white'
                            : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:border-red-500/40'
                        }`}
                      >
                        {r.isAutoHuman ? 'Human Auto ✓' : 'Set Human Auto'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onUpdateRole(r.id, { isAutoBot: !r.isAutoBot })}
                        className={`px-2.5 py-1 text-[11px] font-mono rounded border cursor-pointer transition-colors ${
                          r.isAutoBot
                            ? 'bg-white text-black border-white font-semibold'
                            : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:border-white/40'
                        }`}
                      >
                        {r.isAutoBot ? 'Bot Auto ✓' : 'Set Bot Auto'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onDeleteRole(r.id)}
                        className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                        aria-label={`Delete ${r.roleName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Members & Ban Control View
  const humanCount = members.filter((m) => !m.isBot).length;
  const botCount = members.filter((m) => m.isBot).length;
  const bannedCount = members.filter((m) => m.status === 'banned').length;
  const quarantinedCount = members.filter((m) => m.status === 'quarantined').length;
  const timedOutCount = members.filter((m) => m.status === 'timed_out').length;

  const filtered = members.filter((m) => {
    const matchFilter =
      filter === 'all'
        ? true
        : filter === 'humans'
          ? !m.isBot
          : filter === 'bots'
            ? m.isBot
            : m.status === filter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      m.username.toLowerCase().includes(q) ||
      m.displayName.toLowerCase().includes(q) ||
      m.discordId.includes(q);
    return matchFilter && matchQ;
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="text-xs font-mono text-red-400 uppercase tracking-wider">
          Member Directory & Enforcement
        </div>
        <h1 className="text-2xl font-semibold text-white">Members, Roles & Ban Control</h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          Complete member overview for {snapshot.guild.name} — view member counts, manage assigned roles, and execute instant Ban, Unban, Kick, Timeout, Warn, or Quarantine actions.
        </p>
      </div>

      {/* Live Guild Member Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Server', value: snapshot.guild.memberCount.toLocaleString(), tone: 'text-white' },
          { label: 'Online Now', value: snapshot.guild.onlineCount.toLocaleString(), tone: 'text-red-400' },
          { label: 'Directory Humans', value: humanCount, tone: 'text-white' },
          { label: 'Directory Bots', value: botCount, tone: 'text-zinc-300' },
          { label: 'Banned', value: bannedCount, tone: 'text-red-400' },
          { label: 'Quarantined', value: quarantinedCount, tone: 'text-red-300' },
        ].map((stat) => (
          <div key={stat.label} className="aonix-card rounded-xl p-4 space-y-1">
            <div className="text-[11px] text-zinc-400">{stat.label}</div>
            <div className={`text-2xl font-semibold font-mono tabular-nums ${stat.tone}`}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Add / Sync Member + Default Ban Reason */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newId.trim() || !newName.trim()) return;
            await onAddMember({
              discordId: newId.trim(),
              username: newName.trim(),
              displayName: newName.trim(),
              isBot: newIsBot,
              rolesJson: [newIsBot ? 'Verified Bot' : 'Member'],
            });
            setNewId('');
            setNewName('');
            setNewIsBot(false);
          }}
          className="lg:col-span-2 aonix-card rounded-xl p-5 space-y-3"
        >
          <div className="text-sm font-semibold text-white flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-red-400" />
            Add / Sync Member Record
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              required
              value={newId}
              onChange={(e) => setNewId(e.target.value)}
              placeholder="Discord User ID"
              className="px-3 py-2 text-xs font-mono bg-[#050506] text-white border border-white/10 rounded-lg focus:border-red-500 focus:outline-none"
            />
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Username"
              className="px-3 py-2 text-xs bg-[#050506] text-white border border-white/10 rounded-lg focus:border-red-500 focus:outline-none"
            />
            <label className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 bg-[#050506] border border-white/10 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={newIsBot}
                onChange={(e) => setNewIsBot(e.target.checked)}
                className="accent-red-600"
              />
              Bot Account
            </label>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold text-white aonix-btn-crimson rounded-lg cursor-pointer whitespace-nowrap"
            >
              Add Member
            </button>
          </div>
        </form>

        <div className="aonix-card rounded-xl p-5 space-y-2">
          <div className="text-sm font-semibold text-white">Default Action Reason</div>
          <input
            type="text"
            value={actionReason}
            onChange={(e) => setActionReason(e.target.value)}
            placeholder="Reason attached to Ban/Kick/Timeout"
            className="w-full px-3 py-2 text-xs bg-[#050506] text-white border border-white/10 rounded-lg focus:border-red-500 focus:outline-none"
          />
          <div className="text-[11px] text-zinc-500">
            Every action automatically creates a moderation case and audit log entry.
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 p-1 bg-[#0D0D10] border border-white/[0.08] rounded-lg w-fit">
          {[
            { id: 'all', label: `All (${members.length})` },
            { id: 'humans', label: `Humans (${humanCount})` },
            { id: 'bots', label: `Bots (${botCount})` },
            { id: 'online', label: 'Online' },
            { id: 'banned', label: `Banned (${bannedCount})` },
            { id: 'quarantined', label: `Quarantined (${quarantinedCount})` },
            { id: 'timed_out', label: `Timeout (${timedOutCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                filter === tab.id ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or Discord ID..."
          className="px-3.5 py-2 text-sm bg-[#0D0D10] text-white border border-white/10 rounded-lg focus:border-red-500 focus:outline-none md:w-64"
        />
      </div>

      {/* Full Members Table with Direct BAN / KICK / TIMEOUT / WARN / UNBAN / ROLES */}
      <div className="aonix-card rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.08] text-xs text-zinc-400">
            <tr>
              <th className="py-3.5 px-5 font-medium">Member</th>
              <th className="py-3.5 px-5 font-medium">Roles</th>
              <th className="py-3.5 px-5 font-medium">Status</th>
              <th className="py-3.5 px-5 font-medium text-right">Direct Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-zinc-400">
                  No members match your filter.
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#16161B] border border-white/10 flex items-center justify-center text-xs font-mono font-semibold text-white shrink-0">
                        {m.displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white truncate">{m.displayName}</span>
                          {m.isBot && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-white border border-white/15">
                              BOT
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-zinc-500">
                          @{m.username} · {m.discordId}
                        </div>
                        {m.lastActionReason && (
                          <div className="text-[11px] text-red-300 mt-0.5 truncate max-w-xs">
                            {m.lastActionReason}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-5">
                    <div className="flex flex-wrap items-center gap-1.5 max-w-xs">
                      {(m.rolesJson ?? []).length === 0 ? (
                        <span className="text-xs text-zinc-600">No roles</span>
                      ) : (
                        m.rolesJson.map((rn) => {
                          const meta = roles.find((r) => r.roleName === rn);
                          return (
                            <span
                              key={rn}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] bg-white/[0.05] border border-white/10 text-zinc-200"
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: meta?.colorHex ?? '#EF4444' }}
                              />
                              {rn}
                            </span>
                          );
                        })
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMember(m);
                          setRoleDraft(m.rolesJson ?? []);
                        }}
                        className="px-2 py-0.5 text-[11px] text-red-400 hover:text-white border border-dashed border-red-500/40 rounded cursor-pointer"
                      >
                        + Edit Roles
                      </button>
                    </div>
                  </td>

                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span
                      className={`text-xs font-mono font-semibold uppercase ${
                        m.status === 'banned'
                          ? 'text-red-500'
                          : m.status === 'quarantined' || m.status === 'timed_out'
                            ? 'text-red-300'
                            : m.status === 'kicked'
                              ? 'text-zinc-500'
                              : m.status === 'online'
                                ? 'text-white'
                                : 'text-zinc-400'
                      }`}
                    >
                      [{m.status.replace('_', ' ')}]
                    </span>
                  </td>

                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {m.status === 'banned' || m.status === 'quarantined' || m.status === 'kicked' || m.status === 'timed_out' ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onMemberAction(
                              m.id,
                              m.status === 'banned' ? 'unban' : 'restore',
                              'Restored by server administrator',
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white text-black hover:bg-zinc-200 rounded-md cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          {m.status === 'banned' ? 'Unban' : 'Restore'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onMemberAction(m.id, 'warn', actionReason)}
                            className="px-2.5 py-1.5 text-xs font-medium bg-white/[0.06] hover:bg-white/15 border border-white/10 text-white rounded-md cursor-pointer"
                          >
                            Warn
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onMemberAction(m.id, 'timeout', actionReason, '24 hours')}
                            className="px-2.5 py-1.5 text-xs font-medium bg-white/[0.06] hover:bg-white/15 border border-white/10 text-zinc-200 rounded-md cursor-pointer"
                          >
                            Timeout
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onMemberAction(m.id, 'quarantine', actionReason)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-red-950/70 hover:bg-red-900 border border-red-500/35 text-red-200 rounded-md cursor-pointer"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            Quarantine
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onMemberAction(m.id, 'kick', actionReason)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-white rounded-md cursor-pointer"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            Kick
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onMemberAction(m.id, 'ban', actionReason, 'Permanent')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold aonix-btn-crimson text-white rounded-md cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Ban
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Role Assignment Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md aonix-card rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Manage Roles — {editingMember.displayName}
                </h2>
                <p className="text-xs font-mono text-zinc-400">{editingMember.discordId}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {roles.map((r) => {
                const checked = roleDraft.includes(r.roleName);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      setRoleDraft((prev) =>
                        prev.includes(r.roleName)
                          ? prev.filter((item) => item !== r.roleName)
                          : [...prev, r.roleName],
                      )
                    }
                    className={`w-full px-3.5 py-2.5 rounded-lg border flex items-center justify-between text-left cursor-pointer transition-colors ${
                      checked
                        ? 'bg-red-600/15 border-red-500/50 text-white'
                        : 'bg-[#050506] border-white/10 text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: r.colorHex }}
                      />
                      @{r.roleName}
                    </span>
                    {checked && <Check className="w-4 h-4 text-red-400" />}
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="px-4 py-2 text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await onUpdateMemberRoles(editingMember.id, roleDraft);
                  setEditingMember(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white aonix-btn-crimson rounded-lg cursor-pointer flex items-center gap-1.5"
              >
                <AonixIcon name="role-power" className="w-3.5 h-3.5" />
                Save Roles
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
