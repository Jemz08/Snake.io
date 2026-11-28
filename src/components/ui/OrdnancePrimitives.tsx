import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { GameMode, WeaponType } from '../../types';
import { MODE_ICON_URLS, WEAPON_ICON_URLS } from '../../utils/uiAssets';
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
        {/* Header — 56px clean bar with signature 2px vertical registration notch */}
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

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>

        {/* Optional Action Footer */}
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

interface WeaponArtworkProps {
  weapon: Exclude<WeaponType, null> | 'boost' | 'shield';
  size?: number;
  className?: string;
}

export const WeaponArtwork: React.FC<WeaponArtworkProps> = ({ weapon, size = 24, className = '' }) => (
  <img
    src={WEAPON_ICON_URLS[weapon]}
    alt=""
    aria-hidden="true"
    width={size}
    height={size}
    draggable={false}
    className={`object-contain shrink-0 select-none ${className}`}
    style={{ width: size, height: size }}
  />
);
