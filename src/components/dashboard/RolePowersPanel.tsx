import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AonixIcon } from '../../../packages/icons/src/AonixIcons.tsx';
import type { DashboardSection, GuildSnapshot, RolePowerItem } from '../../types/aonix.ts';
import { AonixActionButton } from './AonixActionButton.tsx';

interface RolePowersPanelProps {
  snapshot: GuildSnapshot;
  onCreateRole: (payload: Partial<RolePowerItem> & { roleName: string }) => Promise<void>;
  onUpdateRole: (id: number, patch: Partial<RolePowerItem>) => Promise<void>;
  onDeleteRole: (id: number) => Promise<void>;
  onApplyPreset: (preset: 'zero-trust' | 'balanced') => Promise<void>;
  onJump: (section: DashboardSection) => void;
  busy: boolean;
}

const POWER_FIELDS: Array<{ key: keyof RolePowerItem; label: string; group: string }> = [
  { key: 'canManageChannels', label: 'Manage Channels', group: 'Core' },
  { key: 'canManageRoles', label: 'Manage Roles', group: 'Core' },
  { key: 'canBanMembers', label: 'Ban Members', group: 'Moderation' },
  { key: 'canKickMembers', label: 'Kick Members', group: 'Moderation' },
  { key: 'canManageWebhooks', label: 'Manage Webhooks', group: 'Security' },
  { key: 'canTriggerLockdown', label: 'Panic Lockdown', group: 'Security' },
  { key: 'canBypassAntiSpam', label: 'Bypass Anti-Spam', group: 'Bypass' },
  { key: 'canBypassAntiLink', label: 'Bypass Link Filter', group: 'Bypass' },
  { key: 'canViewAuditLogs', label: 'View Audit Logs', group: 'Visibility' },
  { key: 'canUseTempVcAdmin', label: 'Temp VC Admin', group: 'Voice' },
  { key: 'canManageMusic', label: 'Control Music', group: 'Voice' },
  { key: 'canCustomizeBot', label: 'Customize Bot', group: 'Admin' },
];

export function RolePowersPanel({
  snapshot,
  onCreateRole,
  onUpdateRole,
  onDeleteRole,
  onApplyPreset,
  onJump,
  busy,
}: RolePowersPanelProps) {
  const [roleName, setRoleName] = useState('');
  const [roleColor, setRoleColor] = useState('#DC2626');
  const [roleTier, setRoleTier] = useState<'executive' | 'security' | 'moderation' | 'staff' | 'member'>('staff');
  const [selectedId, setSelectedId] = useState<number | null>(snapshot.rolePowers[0]?.id ?? null);

  const activeRole =
    snapshot.rolePowers.find((r) => r.id === selectedId) ?? snapshot.rolePowers[0] ?? null;

  const handleAddRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) return;
    await onCreateRole({
      roleName: roleName.trim(),
      roleColor,
      roleTier,
      priority: roleTier === 'executive' ? 90 : roleTier === 'security' ? 80 : roleTier === 'moderation' ? 60 : 40,
      maxActionsPerMin: 5,
    });
    setRoleName('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0D0D10] aonix-hairline flex items-center justify-center text-[#F87171] shrink-0">
            <AonixIcon name="role-power" className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-white">Per-Role Power Matrix</h1>
            <p className="text-sm text-zinc-400 mt-0.5">
              Assign independent powers, bypass permissions, and anti-nuke action caps for every role in {snapshot.guild.name}.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => onApplyPreset('zero-trust')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-white/[0.09] hover:bg-zinc-700 rounded-lg cursor-pointer"
          >
            <AonixIcon name="anti-nuke" className="w-3.5 h-3.5 text-[#F87171]" />
            Zero-Trust Preset
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onApplyPreset('balanced')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-white/[0.09] hover:bg-zinc-700 rounded-lg cursor-pointer"
          >
            <AonixIcon name="shield" className="w-3.5 h-3.5 text-white" />
            Balanced Preset
          </button>
          <AonixActionButton
            buttonKey="customize"
            buttonConfigs={snapshot.branding?.buttonConfigs}
            onClick={() => onJump('button-studio')}
          />
        </div>
      </div>

      {/* Add new custom role */}
      <form
        onSubmit={handleAddRole}
        className="aonix-card rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3"
      >
        <input
          type="text"
          value={roleName}
          onChange={(e) => setRoleName(e.target.value)}
          placeholder="New role name (e.g. Trial Mod)"
          className="md:col-span-2 px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
        />
        <select
          value={roleTier}
          onChange={(e) => setRoleTier(e.target.value as typeof roleTier)}
          className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
        >
          <option value="executive">Executive</option>
          <option value="security">Security</option>
          <option value="moderation">Moderation</option>
          <option value="staff">Staff</option>
          <option value="member">Member</option>
        </select>
        <input
          type="color"
          value={roleColor}
          onChange={(e) => setRoleColor(e.target.value)}
          aria-label="Role color"
          className="w-full h-10 bg-[#050506] aonix-hairline rounded-md p-1 cursor-pointer"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer inline-flex items-center justify-center gap-2"
        >
          <AonixIcon name="role-power" className="w-4 h-4" color="#FFFFFF" />
          Add Role
        </button>
      </form>

      {/* Split View: Roles List + Individual Power Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="aonix-card rounded-xl p-3 space-y-1.5">
          {snapshot.rolePowers.map((role) => {
            const active = activeRole?.id === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setSelectedId(role.id)}
                className={`w-full px-3.5 py-3 rounded-lg flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#141418] border border-[#DC2626]/60' : 'hover:bg-white/[0.09]/40 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: role.roleColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">{role.roleName}</div>
                    <div className="text-xs text-zinc-400 font-mono">
                      {role.roleTier} · {role.maxActionsPerMin}/min
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono text-zinc-500">P{role.priority}</span>
              </button>
            );
          })}
        </div>

        {activeRole && (
          <div className="lg:col-span-2 aonix-card rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.09]/70">
              <div className="flex items-center gap-3">
                <span
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: activeRole.roleColor }}
                />
                <div>
                  <h2 className="text-lg font-semibold text-white">{activeRole.roleName}</h2>
                  <div className="text-xs text-zinc-400 font-mono">
                    Tier: {activeRole.roleTier} · Priority: {activeRole.priority}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDeleteRole(activeRole.id)}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Role
              </button>
            </div>

            {/* Max actions rate limit */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300 font-medium">
                  Anti-Nuke Rate Cap (max destructive actions per minute)
                </span>
                <span className="font-mono text-[#F87171] tabular-nums">
                  {activeRole.maxActionsPerMin} actions/min
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                value={activeRole.maxActionsPerMin}
                onChange={(e) =>
                  onUpdateRole(activeRole.id, { maxActionsPerMin: Number(e.target.value) })
                }
                className="w-full accent-red-600"
              />
            </div>

            {/* 12 Independent Power Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {POWER_FIELDS.map((field) => {
                const enabled = Boolean(activeRole[field.key]);
                return (
                  <button
                    key={field.key}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onUpdateRole(activeRole.id, {
                        [field.key]: !enabled,
                      } as Partial<RolePowerItem>)
                    }
                    className={`p-3.5 rounded-lg aonix-hairline flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      enabled ? 'bg-[#141418] border-[#DC2626]/45' : 'bg-[#050506] hover:bg-[#141418]/50'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{field.label}</div>
                      <div className="text-[11px] text-zinc-500">{field.group}</div>
                    </div>
                    <span
                      className={`text-xs font-mono shrink-0 ${
                        enabled ? 'text-white' : 'text-zinc-500'
                      }`}
                    >
                      {enabled ? 'ALLOW' : 'DENY'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
