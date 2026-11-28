import React from 'react';
import { SnakeAvatarDef, getSnakeAvatarById } from '../utils/snakeAvatars';

interface SnakeAvatarProps {
  avatarId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | number;
  showBadge?: boolean;
  showBorder?: boolean;
  showGlow?: boolean;
  rounded?: 'full' | 'xl' | '2xl' | 'md';
  variant?: 'portrait' | 'card' | 'badge';
  className?: string;
  onClick?: () => void;
  title?: string;
}

/**
 * Displays the sculpted 3D snake head portrait (/assets/snakes/<id>.png) across
 * all 16 classes with quiet Forged Slate-Obsidian framing—zero emojis, zero glows, zero gradients.
 */
export const SnakeAvatar: React.FC<SnakeAvatarProps> = ({
  avatarId = 'angel',
  size = 'md',
  showBorder = true,
  rounded = 'md',
  variant = 'portrait',
  className = '',
  onClick,
  title,
}) => {
  const avatar: SnakeAvatarDef = getSnakeAvatarById(avatarId);

  let pixelSize = 44;
  if (typeof size === 'number') {
    pixelSize = size;
  } else {
    switch (size) {
      case 'xs':
        pixelSize = 24;
        break;
      case 'sm':
        pixelSize = 32;
        break;
      case 'md':
        pixelSize = 44;
        break;
      case 'lg':
        pixelSize = 60;
        break;
      case 'xl':
        pixelSize = 80;
        break;
      case '2xl':
        pixelSize = 112;
        break;
    }
  }

  const roundedClass =
    rounded === 'full'
      ? 'rounded-full'
      : rounded === '2xl'
      ? 'rounded-xl'
      : rounded === 'xl'
      ? 'rounded-lg'
      : 'rounded-md';

  if (variant === 'card') {
    return (
      <div
        onClick={onClick}
        className={`relative rounded-lg overflow-hidden border border-[rgba(232,238,246,0.08)] bg-[#11161E] select-none flex flex-col transition-colors duration-150 ${
          onClick ? 'cursor-pointer hover:border-[rgba(232,238,246,0.2)] hover:bg-[#19202B]' : ''
        } ${className}`}
        style={{ width: pixelSize ? `${pixelSize}px` : '100%' }}
        title={title || `${avatar.name} — ${avatar.title}`}
      >
        {/* Header with subtle class color notch */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[rgba(232,238,246,0.06)] bg-[#0E1219]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: avatar.themeColor }}
            />
            <span className="text-xs font-medium text-[#EEF2F7] truncate">
              {avatar.archetypeLabel}
            </span>
          </div>
          <span className="font-num text-[11px] text-[#6B7687] shrink-0">
            {avatar.badge}
          </span>
        </div>

        {/* 3D Head Portrait Stage */}
        <div className="relative p-3 flex items-center justify-center h-28 bg-[#0A0D12]">
          <img
            src={`/assets/snakes/${avatar.id}.png`}
            alt={avatar.name}
            draggable={false}
            className="w-20 h-20 object-contain select-none"
          />
        </div>

        {/* Footer */}
        <div className="px-3 py-2 bg-[#11161E] border-t border-[rgba(232,238,246,0.06)]">
          <span className="text-xs font-medium text-[#EEF2F7] block truncate">
            {avatar.name}
          </span>
          <span className="text-[11px] text-[#6B7687] block truncate mt-0.5">
            {avatar.title}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden select-none transition-colors duration-150 ${roundedClass} ${
        onClick ? 'cursor-pointer active:scale-95' : ''
      } ${className}`}
      style={{
        width: `${pixelSize}px`,
        height: `${pixelSize}px`,
        backgroundColor: showBorder ? '#0A0D12' : 'transparent',
        border: showBorder ? '1px solid rgba(232, 238, 246, 0.12)' : undefined,
      }}
      title={title || `${avatar.name} (${avatar.archetypeLabel})`}
    >
      <img
        src={`/assets/snakes/${avatar.id}.png`}
        alt={avatar.name}
        draggable={false}
        className="w-[88%] h-[88%] object-contain select-none"
      />
    </div>
  );
};
