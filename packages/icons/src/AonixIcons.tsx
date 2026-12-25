import React from 'react';

export type AonixIconName =
  | 'brand'
  | 'shield'
  | 'anti-nuke'
  | 'anti-raid'
  | 'anti-bot'
  | 'anti-phishing'
  | 'anti-spam'
  | 'lockdown'
  | 'quarantine'
  | 'rollback'
  | 'mod-case'
  | 'warn'
  | 'timeout'
  | 'evidence'
  | 'audio-wave'
  | 'queue'
  | 'premium'
  | 'ultimate'
  | 'tenant'
  | 'status-nominal'
  | 'status-alert'
  | 'status-critical'
  | 'ticket'
  | 'branding'
  | 'one-click'
  | 'audit-bolt'
  | 'role-power'
  | 'temp-vc'
  | 'customize'
  | 'nightmode'
  | 'extra-owner'
  | 'server-scan'
  | 'command-hub';

export interface AonixIconMeta {
  name: AonixIconName;
  label: string;
  category: 'Brand' | 'Security' | 'Moderation' | 'Audio' | 'Status' | 'Platform';
  discordFallback: string;
  description: string;
}

export const AONIX_ICON_CATALOG: AonixIconMeta[] = [
  { name: 'brand', label: 'AONIX Mark', category: 'Brand', discordFallback: '[AONIX]', description: 'Primary hexagonal core emblem.' },
  { name: 'shield', label: 'Core Shield', category: 'Security', discordFallback: '[SHIELD]', description: 'General protection state symbol.' },
  { name: 'anti-nuke', label: 'Anti-Nuke', category: 'Security', discordFallback: '[NUCLEAR-GUARD]', description: 'Destructive burst containment.' },
  { name: 'anti-raid', label: 'Anti-Raid', category: 'Security', discordFallback: '[RAID-GATE]', description: 'Join velocity gate control.' },
  { name: 'anti-bot', label: 'Anti-Bot', category: 'Security', discordFallback: '[BOT-VERIFY]', description: 'Bot whitelist & verification.' },
  { name: 'anti-phishing', label: 'Anti-Phishing', category: 'Security', discordFallback: '[LINK-SCAN]', description: 'Domain & credential lure filter.' },
  { name: 'anti-spam', label: 'Anti-Spam', category: 'Security', discordFallback: '[FLOOD-GUARD]', description: 'Flood & duplicate rate limit.' },
  { name: 'lockdown', label: 'Lockdown', category: 'Security', discordFallback: '[LOCKDOWN]', description: 'Emergency server access freeze.' },
  { name: 'quarantine', label: 'Quarantine', category: 'Security', discordFallback: '[QUARANTINE]', description: 'Least-privilege actor isolation.' },
  { name: 'rollback', label: 'Rollback', category: 'Security', discordFallback: '[ROLLBACK]', description: 'Safe metadata restoration marker.' },
  { name: 'mod-case', label: 'Case Record', category: 'Moderation', discordFallback: '[CASE]', description: 'Structured moderation ledger item.' },
  { name: 'warn', label: 'Warning', category: 'Moderation', discordFallback: '[WARN]', description: 'Escalation warning notice.' },
  { name: 'timeout', label: 'Timeout', category: 'Moderation', discordFallback: '[TIMEOUT]', description: 'Temporary communication hold.' },
  { name: 'evidence', label: 'Evidence', category: 'Moderation', discordFallback: '[EVIDENCE]', description: 'Preserved incident snapshot.' },
  { name: 'audio-wave', label: 'Audio Engine', category: 'Audio', discordFallback: '[AUDIO]', description: 'Authorized stream playback.' },
  { name: 'queue', label: 'Track Queue', category: 'Audio', discordFallback: '[QUEUE]', description: 'Managed playlist queue.' },
  { name: 'premium', label: 'Premium Tier', category: 'Platform', discordFallback: '[PREMIUM]', description: 'Faceted prism tier mark.' },
  { name: 'ultimate', label: 'Ultimate Tier', category: 'Platform', discordFallback: '[ULTIMATE]', description: 'Multi-admin enterprise mark.' },
  { name: 'tenant', label: 'Guild Tenant', category: 'Platform', discordFallback: '[GUILD]', description: 'Isolated server environment.' },
  { name: 'ticket', label: 'Support Ticket', category: 'Platform', discordFallback: '[TICKET]', description: 'Private review channel icon.' },
  { name: 'branding', label: 'Visual Theme', category: 'Platform', discordFallback: '[THEME]', description: 'Per-server embed asset preset.' },
  { name: 'status-nominal', label: 'Nominal', category: 'Status', discordFallback: '[OK]', description: 'Verified operational indicator.' },
  { name: 'status-alert', label: 'Elevated', category: 'Status', discordFallback: '[ALERT]', description: 'Corroborating signal review.' },
  { name: 'status-critical', label: 'Critical', category: 'Status', discordFallback: '[CRITICAL]', description: 'Active containment event.' },
  { name: 'one-click', label: '1-Click Deploy', category: 'Platform', discordFallback: '[DEPLOY]', description: 'Instant automated guild provisioning.' },
  { name: 'audit-bolt', label: 'Audit Bolt', category: 'Security', discordFallback: '[AUDIT]', description: '1-click audit channel synchronization.' },
  { name: 'role-power', label: 'Role Power', category: 'Security', discordFallback: '[ROLE-PWR]', description: 'Granular per-role authority matrix.' },
  { name: 'temp-vc', label: 'Temp VC Hub', category: 'Audio', discordFallback: '[TEMP-VC]', description: 'Join-to-create voice room control.' },
  { name: 'customize', label: 'Customize', category: 'Platform', discordFallback: '[CUSTOM]', description: 'Button logo, label, and theme editor.' },
  { name: 'nightmode', label: 'Nightmode', category: 'Security', discordFallback: '[NIGHTMODE]', description: 'Off-hours admin permission lockdown.' },
  { name: 'extra-owner', label: 'Extra Owner', category: 'Security', discordFallback: '[OWNER]', description: 'Trusted anti-nuke exempt operator.' },
  { name: 'server-scan', label: 'Security Scan', category: 'Security', discordFallback: '[SCAN]', description: 'Full guild hardening audit sweep.' },
  { name: 'command-hub', label: 'Command Hub', category: 'Platform', discordFallback: '[CMD]', description: 'Slash command directory reference.' },
];

export function AonixIcon({
  name,
  className = 'w-5 h-5',
  color = 'currentColor',
  variant = 'geometric',
}: {
  name: AonixIconName;
  className?: string;
  color?: string;
  variant?: 'geometric' | 'outlined' | 'solid';
}) {
  const fillOpacity = variant === 'solid' ? 0.28 : variant === 'geometric' ? 0.14 : 0;
  const strokeWidth = variant === 'outlined' ? 1.75 : 1.5;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      {name === 'brand' && (
        <>
          <path d="M12 2.2 20.5 7v10L12 21.8 3.5 17V7L12 2.2Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M12 6.8 16.5 15.2H7.5L12 6.8Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
          <path d="M10.1 12.8h3.8" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'shield' && (
        <>
          <path d="M12 2.6 19.5 5.8v5.5c0 4.6-3.1 8.6-7.5 10.1-4.4-1.5-7.5-5.5-7.5-10.1V5.8L12 2.6Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M9.1 12.1 11.2 14.2 15.3 9.9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {name === 'anti-nuke' && (
        <>
          <path d="M12 2.5 20 6.2v5.4c0 4.4-3.1 8.2-8 9.9-4.9-1.7-8-5.5-8-9.9V6.2L12 2.5Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M12 7.2 15.2 12H12l1.6 4.8L8.8 11.6H12l-1.2-4.4Z" stroke={color} strokeWidth={1.35} strokeLinejoin="round" />
        </>
      )}
      {name === 'anti-raid' && (
        <>
          <path d="M4 18V7.5L12 3l8 4.5V18" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M8.5 18v-5.5h7V18" stroke={color} strokeWidth={strokeWidth} />
          <path d="M3 18h18M12 7.5v3" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'anti-bot' && (
        <>
          <rect x="5" y="7.5" width="14" height="11" rx="2.5" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M12 3.8v3.7M9.2 12.5h.01M14.8 12.5h.01M9.5 15.5h5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'anti-phishing' && (
        <>
          <path d="M9.5 14.5 7 17a3.2 3.2 0 1 1-4.5-4.5l2.5-2.5M14.5 9.5 17 7a3.2 3.2 0 0 1 4.5 4.5L19 14" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" transform="translate(1 0) scale(0.92)" />
          <path d="M4 20 20 4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'anti-spam' && (
        <>
          <rect x="3.5" y="4.5" width="17" height="11" rx="2" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M7 9h10M7 12h6M7 19.5l3-4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {name === 'lockdown' && (
        <>
          <rect x="5" y="10.5" width="14" height="10" rx="2" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7M12 14.4v2.4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'quarantine' && (
        <>
          <polygon points="12,3 20.5,7.8 20.5,16.2 12,21 3.5,16.2 3.5,7.8" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <circle cx="12" cy="12" r="3.2" stroke={color} strokeWidth={strokeWidth} />
          <path d="M12 3v5.8M12 15.2V21" stroke={color} strokeWidth={1.3} strokeLinecap="round" />
        </>
      )}
      {name === 'rollback' && (
        <>
          <path d="M5 10.5A7.5 7.5 0 1 1 7.2 17" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <path d="M5 6.2v4.5h4.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 8.8v3.5l2.4 1.4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'mod-case' && (
        <>
          <path d="M6.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14l-2.5-1.5-2.5 1.5-2-1.5-2 1.5-2.5-1.5L5 19V5a1.5 1.5 0 0 1 1.5-1.5Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} strokeLinejoin="round" />
          <path d="M8.5 8.5h7M8.5 12h5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'warn' && (
        <>
          <path d="M12 3.5 21 19.5H3L12 3.5Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} strokeLinejoin="round" />
          <path d="M12 9.5v4.5M12 16.7h.01" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'timeout' && (
        <>
          <circle cx="12" cy="12" r="8.5" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M12 7.5V12l3.2 2.2" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {name === 'evidence' && (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2.5" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M8 9h8M8 12.5h8M8 16h4.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'audio-wave' && (
        <>
          <path d="M4 12v1M8 7.5v9M12 4.5v15M16 8.5v7M20 11v2" stroke={color} strokeWidth={strokeWidth + 0.35} strokeLinecap="round" />
        </>
      )}
      {name === 'queue' && (
        <>
          <path d="M4.5 7h11M4.5 12h11M4.5 17h7.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <path d="M17.5 13.2v5.3l3-2.6-3-2.7Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} strokeLinejoin="round" />
        </>
      )}
      {name === 'premium' && (
        <>
          <polygon points="12,3 20.5,9.2 12,21 3.5,9.2" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} strokeLinejoin="round" />
          <path d="M3.5 9.2h17M12 3l3.2 6.2L12 21 8.8 9.2 12 3Z" stroke={color} strokeWidth={1.15} strokeLinejoin="round" />
        </>
      )}
      {name === 'ultimate' && (
        <>
          <path d="M3.5 17.5 5 7.5l4.2 3.5L12 5.5l2.8 5.5L19 7.5l1.5 10h-17Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} strokeLinejoin="round" />
          <path d="M5 20h14" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'tenant' && (
        <>
          <path d="M12 3 20 7.2v9.6L12 21l-8-4.2V7.2L12 3Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} strokeLinejoin="round" />
          <path d="M12 12l8-4.8M12 12v9M12 12 4 7.2" stroke={color} strokeWidth={1.25} />
        </>
      )}
      {name === 'ticket' && (
        <>
          <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2.2a2.3 2.3 0 0 0 0 4.6v2.2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2.2a2.3 2.3 0 0 0 0-4.6V7.5Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M10 9.5v5M14 9.5v5" stroke={color} strokeWidth={1.2} strokeDasharray="2 2" />
        </>
      )}
      {name === 'branding' && (
        <>
          <rect x="4" y="4" width="16" height="16" rx="3" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <circle cx="9" cy="9" r="1.5" fill={color} />
          <path d="M4.5 16.5 9.5 11.5l3.5 3.5 2.5-2.5 4 4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {name === 'status-nominal' && (
        <>
          <circle cx="12" cy="12" r="8.2" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M8.7 12.2 11 14.5l4.6-4.8" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {name === 'status-alert' && (
        <>
          <polygon points="12,3 21,12 12,21 3,12" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M12 8.2v4.3M12 15.6h.01" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'status-critical' && (
        <>
          <polygon points="8,3 16,3 21,8 21,16 16,21 8,21 3,16 3,8" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'one-click' && (
        <>
          <path d="M13 2.5 5 13h6l-1 8.5 9-11h-6l1-8Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} strokeLinejoin="round" />
        </>
      )}
      {name === 'audit-bolt' && (
        <>
          <rect x="4" y="3.5" width="16" height="17" rx="2.5" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M8.5 8h7M8.5 11.5h4.5M14.2 12l-2.2 3h2.4l-1.6 3" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {name === 'role-power' && (
        <>
          <path d="M4 7h16M4 12h16M4 17h16" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <circle cx="9" cy="7" r="2.2" fill="#050506" stroke={color} strokeWidth={strokeWidth} />
          <circle cx="15" cy="12" r="2.2" fill="#050506" stroke={color} strokeWidth={strokeWidth} />
          <circle cx="11" cy="17" r="2.2" fill="#050506" stroke={color} strokeWidth={strokeWidth} />
        </>
      )}
      {name === 'temp-vc' && (
        <>
          <rect x="8.5" y="3.5" width="7" height="10" rx="3.5" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <path d="M18.5 4v4M16.5 6h4" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        </>
      )}
      {name === 'customize' && (
        <>
          <path d="M12 3.2 20 7.8v8.4L12 20.8 4 16.2V7.8L12 3.2Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3" stroke={color} strokeWidth={strokeWidth} />
        </>
      )}
      {name === 'nightmode' && (
        <>
          <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} strokeLinejoin="round" />
          <path d="M16.5 4.5v3M15 6h3" stroke={color} strokeWidth={1.35} strokeLinecap="round" />
        </>
      )}
      {name === 'extra-owner' && (
        <>
          <circle cx="9.2" cy="11.5" r="4.2" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M13.4 11.5h7.1M17.5 11.5v3M20.2 11.5v2.2" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'server-scan' && (
        <>
          <circle cx="12" cy="12" r="8.2" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <circle cx="12" cy="12" r="3.4" stroke={color} strokeWidth={1.3} />
          <path d="M12 12 17.6 6.4M12 3.8v2.2M12 18v2.2M3.8 12H6M18 12h2.2" stroke={color} strokeWidth={1.35} strokeLinecap="round" />
        </>
      )}
      {name === 'command-hub' && (
        <>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={fillOpacity} />
          <path d="M8 9.2 11 12l-3 2.8M12.5 15h4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export const AONIX_OFFICIAL_LOGO_URL =
  'https://cdn.discordapp.com/icons/1519343330196979968/1a58010ec6e8693503b4763912d5dfea.webp?size=3072';

export function AonixBotLogo({
  src,
  alt = 'AONIX CORE Bot Logo',
  className = 'w-8 h-8 rounded-lg',
}: {
  src?: string;
  alt?: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);
  const logoSrc = src || AONIX_OFFICIAL_LOGO_URL;

  if (failed) {
    return (
      <div
        className={`${className} bg-[#0D0D10] border border-red-500/45 flex items-center justify-center text-[#EF4444] shrink-0`}
        aria-label={alt}
      >
        <AonixIcon name="brand" className="w-3/5 h-3/5" />
      </div>
    );
  }

  return (
    <img
      src={logoSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover shrink-0 border border-red-500/35 bg-[#050506]`}
    />
  );
}
