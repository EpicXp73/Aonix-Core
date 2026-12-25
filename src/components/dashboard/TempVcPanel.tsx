import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AonixIcon, type AonixIconName } from '../../../packages/icons/src/AonixIcons.tsx';
import type { DashboardSection, GuildSnapshot, TempVcConfig } from '../../types/aonix.ts';
import { AonixActionButton } from './AonixActionButton.tsx';

interface TempVcPanelProps {
  snapshot: GuildSnapshot;
  onSaveTempVc: (patch: Partial<TempVcConfig>) => Promise<void>;
  onSpawnRoom: (payload: { name?: string; userLimit?: number; privacy?: 'open' | 'locked' | 'hidden' }) => Promise<void>;
  onUpdateRoom: (roomId: string, patch: { privacy?: 'open' | 'locked' | 'hidden'; userLimit?: number }) => Promise<void>;
  onDeleteRoom: (roomId: string) => Promise<void>;
  onJump: (section: DashboardSection) => void;
  busy: boolean;
}

export function TempVcPanel({
  snapshot,
  onSaveTempVc,
  onSpawnRoom,
  onUpdateRoom,
  onDeleteRoom,
  onJump,
  busy,
}: TempVcPanelProps) {
  const vc = snapshot.tempVc;
  const [draft, setDraft] = useState<TempVcConfig | null>(vc);
  const [roomName, setRoomName] = useState('');

  useEffect(() => {
    setDraft(snapshot.tempVc);
  }, [snapshot.tempVc, snapshot.guild.guildId]);

  if (!draft) {
    return <p className="text-sm text-zinc-400">Temp VC is initializing for this server.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0D0D10] aonix-hairline flex items-center justify-center text-[#EF4444] shrink-0">
            <AonixIcon name="temp-vc" className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-white">Temp VC (Join-to-Create) Studio</h1>
            <p className="text-sm text-zinc-400 mt-0.5">
              Automatic private voice channels with custom-logo owner buttons, bitrate control, and auto-cleanup.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => onSaveTempVc({ enabled: !draft.enabled })}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer ${
              draft.enabled
                ? 'bg-white/[0.08] text-white border border-white/25'
                : 'bg-white/[0.09] text-zinc-300 border border-zinc-700'
            }`}
          >
            {draft.enabled ? 'Hub Enabled' : 'Hub Disabled'}
          </button>
          <AonixActionButton
            buttonKey="customize"
            buttonConfigs={snapshot.branding?.buttonConfigs}
            onClick={() => onJump('button-studio')}
          />
        </div>
      </div>

      {/* Hub Settings */}
      <div className="aonix-card rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block text-xs text-zinc-400">
            Category name
            <input
              type="text"
              value={draft.categoryName}
              onChange={(e) => setDraft({ ...draft, categoryName: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Join-to-Create hub channel
            <input
              type="text"
              value={draft.hubChannelName}
              onChange={(e) => setDraft({ ...draft, hubChannelName: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Auto-naming template
            <input
              type="text"
              value={draft.namingTemplate}
              onChange={(e) => setDraft({ ...draft, namingTemplate: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md font-mono"
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Default user limit (0 = unlimited)
            <input
              type="number"
              min={0}
              max={99}
              value={draft.defaultUserLimit}
              onChange={(e) => setDraft({ ...draft, defaultUserLimit: Number(e.target.value) || 0 })}
              className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md font-mono tabular-nums"
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Audio bitrate ({draft.bitrateKbps} kbps)
            <input
              type="range"
              min={64}
              max={384}
              step={32}
              value={draft.bitrateKbps}
              onChange={(e) => setDraft({ ...draft, bitrateKbps: Number(e.target.value) })}
              className="mt-3 w-full accent-[#EF4444]"
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Default room privacy
            <select
              value={draft.defaultPrivacy}
              onChange={(e) =>
                setDraft({ ...draft, defaultPrivacy: e.target.value as TempVcConfig['defaultPrivacy'] })
              }
              className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            >
              <option value="open">Open to members</option>
              <option value="locked">Locked (request entry)</option>
              <option value="hidden">Hidden (invite only)</option>
            </select>
          </label>
        </div>

        {/* Customize 8 Temp VC Control Panel Buttons */}
        <div className="pt-5 border-t border-white/[0.09]/70 space-y-3">
          <div className="text-sm font-semibold text-white">Room Owner Control Panel Buttons</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {draft.controlButtonsJson.map((btn, idx) => (
              <div
                key={btn.key}
                className={`p-3 rounded-lg aonix-hairline space-y-2 ${
                  btn.enabled ? 'bg-[#050506]' : 'bg-[#050506]/40 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#F87171]">
                    <AonixIcon name={btn.icon as AonixIconName} className="w-4 h-4" />
                    <span className="text-xs font-mono text-zinc-400">{btn.key}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...draft.controlButtonsJson];
                      next[idx] = { ...btn, enabled: !btn.enabled };
                      setDraft({ ...draft, controlButtonsJson: next });
                    }}
                    className={`text-[11px] font-mono cursor-pointer ${
                      btn.enabled ? 'text-white' : 'text-zinc-500'
                    }`}
                  >
                    {btn.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <input
                  type="text"
                  value={btn.label}
                  onChange={(e) => {
                    const next = [...draft.controlButtonsJson];
                    next[idx] = { ...btn, label: e.target.value };
                    setDraft({ ...draft, controlButtonsJson: next });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#0D0D10] text-white aonix-hairline rounded"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-white/[0.09]/70 flex justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onSaveTempVc({
                categoryName: draft.categoryName,
                hubChannelName: draft.hubChannelName,
                namingTemplate: draft.namingTemplate,
                defaultUserLimit: draft.defaultUserLimit,
                bitrateKbps: draft.bitrateKbps,
                defaultPrivacy: draft.defaultPrivacy,
                autoDeleteDelaySec: draft.autoDeleteDelaySec,
                controlButtonsJson: draft.controlButtonsJson,
              })
            }
            className="px-5 py-2.5 text-sm font-medium text-white aonix-btn-crimson rounded-lg cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
          >
            <AonixIcon name="temp-vc" className="w-4 h-4" color="#FFFFFF" />
            {busy ? 'Saving...' : 'Save Temp VC Hub'}
          </button>
        </div>
      </div>

      {/* Interactive Active Rooms Console */}
      <div className="aonix-card rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Active Temporary Voice Rooms</h2>
            <p className="text-xs text-zinc-400">
              Spawn a test room and try live owner controls (Lock, Hide, Open, Delete).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Optional room name"
              className="px-3 py-2 text-xs bg-[#050506] text-white aonix-hairline rounded-md w-44"
            />
            <AonixActionButton
              buttonKey="tempVcCreate"
              buttonConfigs={snapshot.branding?.buttonConfigs}
              disabled={busy}
              onClick={async () => {
                await onSpawnRoom({ name: roomName.trim() || undefined });
                setRoomName('');
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {draft.activeRoomsJson.length === 0 ? (
            <div className="text-sm text-zinc-400 py-4">
              No active temporary voice rooms. Spawn one to preview live controls.
            </div>
          ) : (
            draft.activeRoomsJson.map((room) => (
              <div
                key={room.id}
                className="p-4 rounded-lg bg-[#050506] aonix-hairline space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{room.name}</div>
                    <div className="text-xs text-zinc-400 font-mono mt-0.5">
                      Host: {room.ownerTag} · {room.bitrateKbps} kbps · Limit {room.userLimit || 'Unlimited'}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono ${
                      room.privacy === 'open'
                        ? 'text-white'
                        : room.privacy === 'locked'
                          ? 'text-red-300'
                          : 'text-red-400'
                    }`}
                  >
                    {room.privacy}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.09]/60">
                  {(['open', 'locked', 'hidden'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      disabled={busy}
                      onClick={() => onUpdateRoom(room.id, { privacy: p })}
                      className={`px-2.5 py-1 text-xs rounded capitalize cursor-pointer ${
                        room.privacy === p
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-white/[0.09] text-zinc-300 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDeleteRoom(room.id)}
                    className="ml-auto p-1.5 text-zinc-400 hover:text-red-400 cursor-pointer"
                    aria-label="Close room"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
