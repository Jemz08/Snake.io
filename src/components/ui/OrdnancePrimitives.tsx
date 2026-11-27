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
  children: React.ReactNode;
}

/**
 * Unified Ordnance Bay modal frame — guarantees consistent header height,
 * safe-area padding, non-clipping close button, and clean inner scrolling across all screen sizes.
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080B]/85 backdrop-blur-sm select-none"
      style={{
        paddingTop: 'max(10px, env(safe-area-inset-top, 10px))',
        paddingRight: 'max(10px, env(safe-area-inset-right, 10px))',
        paddingBottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
        paddingLeft: 'max(10px, env(safe-area-inset-left, 10px))',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !closeDisabled) {
          playRetroButtonClick();
          onClose();
        }
      }}
    >
      <div
        className={`relative w-full ${maxWidthClass} ob-panel-solid flex flex-col max-h-[92dvh] overflow-hidden text-[#F1F3F5]`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Rail */}
        <div className="h-[2px] w-full bg-[#28313E] shrink-0">
          <div className="h-full w-24 bg-[#F5A623]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5 border-b border-[#28313E] bg-[#0F1319] shrink-0 min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {icon && (
              <div className="w-9 h-9 rounded-lg bg-[#1B222C] border border-[#333F50] flex items-center justify-center shrink-0 overflow-hidden text-[#F5A623]">
                {icon}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-wide uppercase text-[#F1F3F5] truncate leading-tight">
                  {title}
                </h2>
                {badge && (
                  <span className="shrink-0 px-2 py-0.5 rounded bg-[#F5A623]/15 border border-[#F5A623]/40 text-[#F5A623] font-num text-[11px] font-bold uppercase leading-none">
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-xs text-[#98A3B3] truncate mt-0.5 leading-snug">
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
              className="ob-btn-icon hover:border-[#E5484D]/70 hover:text-white disabled:opacity-35"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-4 py-2.5 sm:px-5 sm:py-3 border-t border-[#28313E] bg-[#0F1319] shrink-0">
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

export const ModeEmblem: React.FC<ModeEmblemProps> = ({ mode, size = 28, className = '' }) => (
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

export const WeaponArtwork: React.FC<WeaponArtworkProps> = ({ weapon, size = 28, className = '' }) => (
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
