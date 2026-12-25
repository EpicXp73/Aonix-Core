import React, { useEffect, useState } from 'react';
import {
  AonixIcon,
  AONIX_ICON_CATALOG,
  type AonixIconName,
} from '../../../packages/icons/src/AonixIcons.tsx';
import { DEFAULT_BUTTON_CONFIGS } from '../../../packages/shared/src/plans.ts';
import type { ButtonStyleConfig, CustomBranding, GuildSnapshot } from '../../types/aonix.ts';
import { AonixActionButton } from './AonixActionButton.tsx';

interface ButtonStudioPanelProps {
  snapshot: GuildSnapshot;
  onSaveBranding: (patch: Partial<CustomBranding>) => Promise<void>;
  busy: boolean;
}

const BUTTON_META: Array<{ key: string; title: string; location: string }> = [
  { key: 'oneClickSetup', title: '1-Click Setup', location: 'Overview & Setup Center' },
  { key: 'lockdown', title: 'Panic Lockdown', location: 'Overview & Security' },
  { key: 'auditSetup', title: 'Audit Log Sync', location: 'Setup & Logging' },
  { key: 'saveSecurity', title: 'Apply Defense', location: 'Anti-Nuke / Anti-Raid' },
  { key: 'customize', title: 'Customize', location: 'Every Dashboard Panel' },
  { key: 'tempVcCreate', title: 'Spawn Voice Room', location: 'Temp VC Studio' },
  { key: 'rolePowerSave', title: 'Save Role Power', location: 'Role Power Matrix' },
  { key: 'backupNow', title: 'Snapshot Backup', location: 'Overview & Anti-Nuke' },
];

const COLOR_SWATCHES = ['#DC2626', '#DC2626', '#EF4444', '#DC2626', '#DC2626', '#D97706'];

export function ButtonStudioPanel({ snapshot, onSaveBranding, busy }: ButtonStudioPanelProps) {
  const [configs, setConfigs] = useState<Record<string, ButtonStyleConfig>>({
    ...DEFAULT_BUTTON_CONFIGS,
    ...(snapshot.branding?.buttonConfigs ?? {}),
  });

  useEffect(() => {
    setConfigs({
      ...DEFAULT_BUTTON_CONFIGS,
      ...(snapshot.branding?.buttonConfigs ?? {}),
    });
  }, [snapshot.branding?.buttonConfigs, snapshot.guild.guildId]);

  const update = (key: string, patch: Partial<ButtonStyleConfig>) => {
    setConfigs((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? DEFAULT_BUTTON_CONFIGS[key]), ...patch },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0D0D10] aonix-hairline flex items-center justify-center text-[#EF4444] shrink-0">
            <AonixIcon name="customize" className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-white">Button & Logo Studio</h1>
            <p className="text-sm text-zinc-400 mt-0.5">
              Customize every dashboard and bot action button with its own unique AONIX SVG logo, label, color, and style.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfigs({ ...DEFAULT_BUTTON_CONFIGS })}
            className="px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white bg-white/[0.09] rounded-lg cursor-pointer"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onSaveBranding({ buttonConfigs: configs })}
            className="px-5 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-lg cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
          >
            <AonixIcon name="customize" className="w-4 h-4" color="#FFFFFF" />
            {busy ? 'Saving...' : 'Save All Buttons'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {BUTTON_META.map((meta) => {
          const cfg = configs[meta.key] ?? DEFAULT_BUTTON_CONFIGS[meta.key];
          return (
            <div
              key={meta.key}
              className="aonix-card rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">{meta.title}</div>
                  <div className="text-xs text-zinc-500">{meta.location}</div>
                </div>
                <AonixActionButton
                  buttonKey={meta.key}
                  buttonConfigs={configs}
                  onClick={() => {}}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.09]/70">
                <label className="block text-xs text-zinc-400">
                  Button label
                  <input
                    type="text"
                    value={cfg.label}
                    onChange={(e) => update(meta.key, { label: e.target.value })}
                    className="mt-1 w-full px-2.5 py-1.5 text-xs bg-[#050506] text-white aonix-hairline rounded"
                  />
                </label>
                <label className="block text-xs text-zinc-400">
                  Button logo (SVG)
                  <select
                    value={cfg.icon}
                    onChange={(e) => update(meta.key, { icon: e.target.value as AonixIconName })}
                    className="mt-1 w-full px-2.5 py-1.5 text-xs bg-[#050506] text-white aonix-hairline rounded"
                  >
                    {AONIX_ICON_CATALOG.map((ic) => (
                      <option key={ic.name} value={ic.name}>
                        {ic.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => update(meta.key, { colorHex: hex })}
                      className={`w-6 h-6 rounded cursor-pointer border-2 ${
                        cfg.colorHex === hex ? 'border-white' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Set color ${hex}`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1 p-0.5 bg-[#050506] aonix-hairline rounded-md">
                  {(['solid', 'outline', 'glass'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => update(meta.key, { style: st })}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded capitalize cursor-pointer ${
                        cfg.style === st ? 'bg-white/[0.09] text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
