import React, { useEffect } from 'react';
import {
  X,
  Feather,
  Flame,
  Sparkles,
  Gauge,
  Wind,
  Radio,
  Sun,
  Snowflake,
  Droplets,
  Zap,
  Ghost,
  Eye,
  Clock,
  Users,
  Shield,
  Orbit,
} from 'lucide-react';
import { GameMode, SkillIconKey } from '../../types';
import { MODE_ICON_URLS } from '../../utils/uiAssets';
import { playRetroButtonClick } from '../../utils/audio';

interface ModalShellProps {
  id?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
  maxWidthClass?: string;
  accentColor?: string;
  children: React.ReactNode;
}

/**
 * Unified Arena Dialog Shell — Forged Slate-Obsidian surface with signature 2px
 * registration notch, consistent 56px header, quiet 8% hairlines, and safe-area padding.
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  id,
  title,
  subtitle,
  badge,
  icon,
  headerRight,
  footer,
  onClose,
  closeDisabled = false,
  maxWidthClass = 'max-w-3xl',
  accentColor = '#E8A32A',
  children,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !closeDisabled) {
        playRetroButtonClick();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, closeDisabled]);

  return (
    <div
      id={id}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080C]/84 backdrop-blur-sm select-none ui-modal-backdrop"
      style={{
        paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
        paddingRight: 'max(12px, env(safe-area-inset-right, 12px))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))',
        paddingLeft: 'max(12px, env(safe-area-inset-left, 12px))',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !closeDisabled) {
          playRetroButtonClick();
          onClose();
        }
      }}
    >
      <div
        className={`relative w-full ${maxWidthClass} ob-panel-solid flex flex-col max-h-[90dvh] overflow-hidden text-[#EEF2F7] ui-modal-dialog`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 h-14 border-b border-[rgba(232,238,246,0.08)] bg-[#0E1219] shrink-0 min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className="w-0.5 h-5 rounded-full shrink-0"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            {icon && (
              <div className="w-7 h-7 rounded-md bg-[#19202B] border border-[rgba(232,238,246,0.08)] flex items-center justify-center shrink-0 overflow-hidden text-[#99A4B3]">
                {icon}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-base sm:text-lg font-semibold text-[#EEF2F7] truncate leading-tight">
                  {title}
                </h2>
                {badge && (
                  <span className="shrink-0 font-num text-xs font-medium text-[#99A4B3]">
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-xs text-[#6B7687] truncate leading-snug">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerRight}
            <button
              type="button"
              disabled={closeDisabled}
              onClick={() => {
                playRetroButtonClick();
                onClose();
              }}
              aria-label={`Close ${title}`}
              title="Close"
              className="ob-btn-icon disabled:opacity-35"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>

        {footer && (
          <div className="px-4 py-3 sm:px-5 border-t border-[rgba(232,238,246,0.08)] bg-[#0E1219] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

interface ModeEmblemProps {
  mode: GameMode;
  size?: number;
  className?: string;
}

export const ModeEmblem: React.FC<ModeEmblemProps> = ({ mode, size = 24, className = '' }) => (
  <img
    src={MODE_ICON_URLS[mode]}
    alt=""
    aria-hidden="true"
    width={size}
    height={size}
    draggable={false}
    className={`object-contain shrink-0 select-none ${className}`}
    style={{ width: size, height: size }}
  />
);

interface SkillIconProps {
  iconKey: SkillIconKey;
  size?: number;
  className?: string;
  color?: string;
}

/**
 * Distinct vector emblem for each of the 16 snake signature skills.
 */
export const SkillIcon: React.FC<SkillIconProps> = ({
  iconKey,
  size = 18,
  className = '',
  color,
}) => {
  const props = {
    size,
    strokeWidth: 1.85,
    className: `shrink-0 ${className}`,
    style: color ? { color } : undefined,
  };
  switch (iconKey) {
    case 'angel_dash':
      return <Feather {...props} />;
    case 'devil_rage':
      return <Flame {...props} />;
    case 'void_blink':
      return <Sparkles {...props} />;
    case 'robot_overdrive':
      return <Gauge {...props} />;
    case 'dragon_breath':
      return <Wind {...props} />;
    case 'cyber_pulse':
      return <Radio {...props} />;
    case 'phoenix_rebirth':
      return <Sun {...props} />;
    case 'frost_field':
      return <Snowflake {...props} />;
    case 'venom_trail':
      return <Droplets {...props} />;
    case 'storm_strike':
      return <Zap {...props} />;
    case 'phantom_phase':
      return <Ghost {...props} />;
    case 'vampire_hunt':
      return <Eye {...props} />;
    case 'chrono_warp':
      return <Clock {...props} />;
    case 'ninja_clone':
      return <Users {...props} />;
    case 'crystal_shield':
      return <Shield {...props} />;
    case 'alien_gravity':
      return <Orbit {...props} />;
    default:
      return <Zap {...props} />;
  }
};
