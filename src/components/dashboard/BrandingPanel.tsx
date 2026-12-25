import React, { useEffect, useState } from 'react';
import { AonixBotLogo, AonixIcon, AONIX_OFFICIAL_LOGO_URL } from '../../../packages/icons/src/AonixIcons.tsx';
import type { CustomBranding, GuildSnapshot } from '../../types/aonix.ts';

interface BrandingPanelProps {
  snapshot: GuildSnapshot;
  onSaveBranding: (patch: Partial<CustomBranding>) => Promise<void>;
  busy: boolean;
}

const BANNER_PRESETS = [
  {
    label: 'Obsidian Wave',
    url: '/src/assets/images/aonix_banner_obsidian_1798179108042.jpg',
  },
  {
    label: 'Brushed Steel',
    url: '/src/assets/images/aonix_banner_steel_1798179109418.jpg',
  },
];

const COLOR_PRESETS = ['#DC2626', '#DC2626', '#EF4444', '#DC2626', '#D97706'];

export function BrandingPanel({ snapshot, onSaveBranding, busy }: BrandingPanelProps) {
  const [draft, setDraft] = useState<CustomBranding>(snapshot.branding);

  useEffect(() => {
    setDraft(snapshot.branding);
  }, [snapshot.branding, snapshot.guild.guildId]);

  const prefixLabel =
    draft.fallbackMode === 'label-prefix'
      ? '[SHIELD] '
      : draft.fallbackMode === 'asset-embed'
        ? '[AONIX-ASSET] '
        : '';

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <AonixIcon name="branding" className="w-5 h-5 text-[#F87171]" />
          <h1 className="text-2xl font-semibold text-white">Custom Branding & Visual Theme</h1>
        </div>
        <p className="text-sm text-zinc-400">
          Changes apply exclusively to {snapshot.guild.name} and never affect other servers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="aonix-card rounded-xl p-6 space-y-5">
          <label className="block text-xs text-zinc-400">
            Bot logo URL
            <div className="mt-1.5 flex items-center gap-2">
              <AonixBotLogo src={draft.serverLogoUrl} className="w-9 h-9 rounded-lg" />
              <input
                type="text"
                value={draft.serverLogoUrl || AONIX_OFFICIAL_LOGO_URL}
                onChange={(e) => setDraft({ ...draft, serverLogoUrl: e.target.value })}
                className="flex-1 px-3 py-2 text-xs font-mono bg-[#050506] text-white aonix-hairline rounded-md"
              />
              <button
                type="button"
                onClick={() => setDraft({ ...draft, serverLogoUrl: AONIX_OFFICIAL_LOGO_URL })}
                className="px-3 py-2 text-xs text-zinc-300 hover:text-white bg-white/[0.09] rounded-md whitespace-nowrap cursor-pointer"
              >
                Reset
              </button>
            </div>
          </label>

          <label className="block text-xs text-zinc-400">
            Embed title prefix
            <input
              type="text"
              value={draft.embedTitlePrefix}
              onChange={(e) => setDraft({ ...draft, embedTitlePrefix: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            />
          </label>

          <label className="block text-xs text-zinc-400">
            Embed footer label
            <input
              type="text"
              value={draft.embedFooter}
              onChange={(e) => setDraft({ ...draft, embedFooter: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
            />
          </label>

          <div className="space-y-2">
            <div className="text-xs text-zinc-400">Server accent color</div>
            <div className="flex flex-wrap items-center gap-2.5">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setDraft({ ...draft, embedColorHex: hex })}
                  className={`w-8 h-8 rounded-md cursor-pointer border-2 ${
                    draft.embedColorHex === hex ? 'border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
              <input
                type="text"
                value={draft.embedColorHex}
                onChange={(e) => setDraft({ ...draft, embedColorHex: e.target.value })}
                className="w-28 px-2.5 py-1.5 text-xs font-mono bg-[#050506] text-white aonix-hairline rounded-md"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-zinc-400">Dashboard banner preset</div>
            <div className="grid grid-cols-2 gap-3">
              {BANNER_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setDraft({ ...draft, bannerUrl: preset.url })}
                  className={`rounded-lg overflow-hidden text-left border cursor-pointer ${
                    draft.bannerUrl === preset.url ? 'border-[#DC2626]' : 'border-white/[0.09]'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-16 object-cover"
                  />
                  <div className="px-2.5 py-1.5 text-xs text-zinc-300 bg-[#050506]">
                    {preset.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-xs text-zinc-400">
              SVG icon style
              <select
                value={draft.iconStyle}
                onChange={(e) =>
                  setDraft({ ...draft, iconStyle: e.target.value as CustomBranding['iconStyle'] })
                }
                className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
              >
                <option value="geometric">Geometric</option>
                <option value="outlined">Outlined</option>
                <option value="solid">Solid</option>
              </select>
            </label>
            <label className="block text-xs text-zinc-400">
              Discord fallback mode
              <select
                value={draft.fallbackMode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    fallbackMode: e.target.value as CustomBranding['fallbackMode'],
                  })
                }
                className="mt-1.5 w-full px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
              >
                <option value="label-prefix">Clean text labels</option>
                <option value="asset-embed">Graphical asset embeds</option>
                <option value="plain-header">Plain header text</option>
              </select>
            </label>
          </div>

          <div className="pt-3 border-t border-white/[0.09]/70 flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() => onSaveBranding(draft)}
              className="px-5 py-2.5 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Branding'}
            </button>
          </div>
        </div>

        {/* Live Discord Embed Preview */}
        <div className="aonix-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Live Discord Embed Preview</h2>
            <span className="text-xs text-zinc-400">No Unicode emojis</span>
          </div>

          <div
            className="rounded-lg bg-[#050506] aonix-hairline overflow-hidden"
            style={{ boxShadow: `inset 0 2px 0 0 ${draft.embedColorHex}` }}
          >
            <div className="p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-xs font-mono text-zinc-300">
                <AonixBotLogo src={draft.serverLogoUrl} className="w-6 h-6 rounded-full" />
                <span>{draft.embedTitlePrefix}</span>
              </div>
              <div className="text-base font-semibold text-white">
                {prefixLabel}Security Containment Report
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Correlated webhook and channel deletion events crossed configured thresholds inside 45 seconds. Actor has been quarantined pending moderator review.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div>
                  <div className="text-zinc-500">Policy Mode</div>
                  <div className="text-zinc-200 font-mono">Multi-signal verified</div>
                </div>
                <div>
                  <div className="text-zinc-500">Fallback Layout</div>
                  <div className="text-zinc-200 font-mono">{draft.fallbackMode}</div>
                </div>
              </div>
              <img
                src={draft.bannerUrl}
                alt="Embed banner preview"
                referrerPolicy="no-referrer"
                className="w-full h-28 object-cover rounded-md mt-2"
              />
              <div className="pt-2 border-t border-white/[0.09]/70 text-[11px] text-zinc-500">
                {draft.embedFooter}
              </div>
            </div>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            Discord requires custom emojis to be uploaded per guild. By combining dashboard-hosted SVG icons, branded embed banners, and clean text labels, AONIX CORE maintains consistent identity across every server automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
