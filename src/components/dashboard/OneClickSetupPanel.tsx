import React from 'react';
import { Check } from 'lucide-react';
import { AonixBotLogo, AonixIcon } from '../../../packages/icons/src/AonixIcons.tsx';
import { DEFAULT_AUDIT_CHANNELS } from '../../../packages/shared/src/plans.ts';
import type { DashboardSection, GuildSnapshot } from '../../types/aonix.ts';
import { AonixActionButton } from './AonixActionButton.tsx';

interface OneClickSetupPanelProps {
  snapshot: GuildSnapshot;
  onRunOneClick: (profile: 'zero-nuke' | 'balanced' | 'creator-hub') => Promise<void>;
  onSyncAuditLogs: () => Promise<void>;
  onJump: (section: DashboardSection) => void;
  busy: boolean;
}

export function OneClickSetupPanel({
  snapshot,
  onRunOneClick,
  onSyncAuditLogs,
  onJump,
  busy,
}: OneClickSetupPanelProps) {
  const buttons = snapshot.branding?.buttonConfigs;
  const auditChannels =
    snapshot.branding?.auditChannels && snapshot.branding.auditChannels.length > 0
      ? snapshot.branding.auditChannels
      : DEFAULT_AUDIT_CHANNELS;

  const profiles: Array<{
    id: 'zero-nuke' | 'balanced' | 'creator-hub';
    title: string;
    subtitle: string;
    icon: 'anti-nuke' | 'shield' | 'temp-vc';
    accent: string;
    items: string[];
  }> = [
    {
      id: 'zero-nuke',
      title: 'Zero-Nuke Fortress',
      subtitle: 'Maximum protection against rogue admins, webhooks, and raid bursts.',
      icon: 'anti-nuke',
      accent: '#DC2626',
      items: [
        'Channel delete limit locked at 2 / role delete at 1',
        'Webhook kill switch & vanity URL guard enabled',
        'Role hierarchy protection & multi-signal rollback',
        '6 isolated audit log channels activated immediately',
      ],
    },
    {
      id: 'balanced',
      title: 'Balanced Community',
      subtitle: 'Strong anti-spam & raid protection with comfortable staff freedom.',
      icon: 'shield',
      accent: '#DC2626',
      items: [
        'Smart anti-phishing & duplicate flood shield',
        'Join velocity gate set to 12 joins per 15s',
        'Auto role, welcome embeds & ticket system enabled',
        'Standard 6-channel audit logging suite synced',
      ],
    },
    {
      id: 'creator-hub',
      title: 'Creator Voice Suite',
      subtitle: 'High-bitrate Temp VC hub paired with full security & moderation.',
      icon: 'temp-vc',
      accent: '#EF4444',
      items: [
        'Join-to-Create hub at 192 kbps with 12-seat default',
        'All 8 custom-icon Temp VC control buttons enabled',
        'Anti-raid verification & link filtering turned on',
        'Complete voice & moderation audit trail enabled',
      ],
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="aonix-card rounded-xl p-6 lg:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <AonixBotLogo
            src={snapshot.branding?.serverLogoUrl}
            className="w-14 h-14 rounded-xl"
          />
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#F87171]">Automated Provisioning</div>
            <h1 className="text-2xl font-semibold text-white">1-Click Full Server Setup</h1>
            <p className="text-sm text-zinc-400 max-w-2xl">
              Deploy Zero-Nuke protection, all 6 audit log channels, role hierarchy limits, core modules, and the Temp VC hub for {snapshot.guild.name} in a single action.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <AonixActionButton
            buttonKey="customize"
            buttonConfigs={buttons}
            onClick={() => onJump('button-studio')}
          />
          <AonixActionButton
            buttonKey="auditSetup"
            buttonConfigs={buttons}
            disabled={busy}
            onClick={onSyncAuditLogs}
          />
        </div>
      </div>

      {/* 3 Setup Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {profiles.map((p) => (
          <div
            key={p.id}
            className="aonix-card rounded-xl p-6 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div
                className="w-11 h-11 rounded-lg flex items-center justify-center border border-white/10"
                style={{ backgroundColor: `${p.accent}1f`, color: p.accent }}
              >
                <AonixIcon name={p.icon} className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-white">{p.title}</h2>
                <p className="text-xs text-zinc-400 leading-relaxed">{p.subtitle}</p>
              </div>
              <div className="space-y-2.5 pt-3 border-t border-white/[0.09]/70 text-xs text-zinc-300">
                {p.items.map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#F87171] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onRunOneClick(p.id)}
              style={{ backgroundColor: p.accent }}
              className="w-full py-2.5 px-4 text-sm font-medium text-white rounded-lg hover:brightness-110 transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            >
              <AonixIcon name="one-click" className="w-4 h-4" color="#FFFFFF" />
              {busy ? 'Applying...' : `Deploy ${p.title}`}
            </button>
          </div>
        ))}
      </div>

      {/* Audit Log Suite Status */}
      <div className="aonix-card rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">1-Click Audit Log Channel Suite</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Dedicated channels mapped per event category for instant forensics and tamper-evident history.
            </p>
          </div>
          <AonixActionButton
            buttonKey="auditSetup"
            buttonConfigs={buttons}
            disabled={busy}
            onClick={onSyncAuditLogs}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {auditChannels.map((ch) => (
            <div
              key={ch.key}
              className="p-4 rounded-lg bg-[#050506] aonix-hairline flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-white truncate">{ch.label}</div>
                <div className="text-xs font-mono text-[#F87171] mt-0.5 truncate">
                  {ch.channelName}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className={`text-xs font-mono ${ch.enabled ? 'text-white' : 'text-zinc-500'}`}>
                  {ch.enabled ? 'Active' : 'Off'}
                </div>
                <div className="text-[11px] text-zinc-500 font-mono">{ch.retentionDays}d</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
