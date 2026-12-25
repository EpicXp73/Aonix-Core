import React from 'react';
import { AonixIcon, type AonixIconName } from '../../../packages/icons/src/AonixIcons.tsx';
import { DEFAULT_BUTTON_CONFIGS } from '../../../packages/shared/src/plans.ts';
import type { ButtonStyleConfig } from '../../types/aonix.ts';

interface AonixActionButtonProps {
  buttonKey: string;
  buttonConfigs?: Record<string, ButtonStyleConfig>;
  fallbackLabel?: string;
  fallbackIcon?: AonixIconName;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

const BLUE_REMAP = new Set(['#2563EB', '#1D4ED8', '#3B82F6', '#0EA5E9', '#38BDF8', '#6366F1', '#10B981']);

export function AonixActionButton({
  buttonKey,
  buttonConfigs,
  fallbackLabel,
  fallbackIcon,
  onClick,
  disabled = false,
  className = '',
}: AonixActionButtonProps) {
  const preset = DEFAULT_BUTTON_CONFIGS[buttonKey] ?? {
    label: fallbackLabel || 'Action',
    icon: fallbackIcon || 'shield',
    colorHex: '#DC2626',
    style: 'solid' as const,
  };
  const cfg = buttonConfigs?.[buttonKey] ?? preset;
  const iconName = (cfg.icon || fallbackIcon || 'shield') as AonixIconName;
  const label = cfg.label || fallbackLabel || preset.label;
  // Auto-harmonize legacy blue/sky defaults to crimson/white unless user picks a distinct custom color
  const rawColor = (cfg.colorHex || preset.colorHex).toUpperCase();
  const color = BLUE_REMAP.has(rawColor) ? preset.colorHex : cfg.colorHex || preset.colorHex;

  const styleClasses =
    cfg.style === 'outline'
      ? 'bg-white/[0.03] border hover:bg-red-600/15 text-white'
      : cfg.style === 'glass'
        ? 'bg-black/60 backdrop-blur-md border border-white/15 hover:border-red-500/50 text-white'
        : 'border border-red-300/20 text-white hover:brightness-110 shadow-[0_10px_28px_-12px_rgba(220,38,38,0.85)]';

  const inlineStyle: React.CSSProperties =
    cfg.style === 'solid'
      ? { background: `linear-gradient(180deg, ${color} 0%, #991B1B 100%)` }
      : cfg.style === 'outline'
        ? { borderColor: color === '#FFFFFF' ? 'rgba(255,255,255,0.22)' : `${color}80`, color: '#FFFFFF' }
        : { borderColor: 'rgba(255,255,255,0.14)' };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={inlineStyle}
      className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 ${styleClasses} ${className}`}
    >
      <span
        className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
        style={{
          backgroundColor: cfg.style === 'solid' ? 'rgba(0,0,0,0.32)' : 'rgba(239,68,68,0.14)',
        }}
      >
        <AonixIcon
          name={iconName}
          className="w-3.5 h-3.5"
          color={cfg.style === 'solid' ? '#FFFFFF' : color === '#FFFFFF' ? '#FFFFFF' : '#EF4444'}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}
