import React from 'react';
import { Snake } from '../types';
import { getArchetypeAbility } from '../utils/archetypeAbilities';
import { SnakeAvatar } from './SnakeAvatar';

interface AbilityButtonProps {
  player: Snake | null;
  onTrigger: () => void;
  scale?: number;
  opacity?: number;
}

/**
 * Scale-accurate Ability Trigger Button (Ordnance Bay style).
 * Computes real pixel dimensions from `scale` instead of CSS transform scaling,
 * preventing overlap with Boost & Aim controls at every scale setting (60%-150%).
 */
export const AbilityButton: React.FC<AbilityButtonProps> = ({
  player,
  onTrigger,
  scale = 1.0,
  opacity = 0.95,
}) => {
  if (!player) return null;

  const archetype = player.archetype || 'cyber';
  const abilityDef = getArchetypeAbility(archetype);
  const cooldownTimer = player.abilityCooldownTimer || 0;
  const activeTimer = player.abilityActiveTimer || 0;
  const isReady = cooldownTimer <= 0;
  const isActive = activeTimer > 0;
  const cdRatio = !isReady ? Math.min(1, cooldownTimer / abilityDef.activeCooldown) : 0;

  const s = Math.max(0.6, Math.min(1.5, scale));
  const btnSize = Math.round(54 * s);
  const avatarSize = Math.round(30 * s);
  const labelMaxW = Math.max(66, Math.round(78 * s));
  const labelFontSize = Math.max(9, Math.round(10 * s));

  const avatarId = archetype === 'blackhole' || archetype === 'phantom' ? 'void' : archetype;

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isReady && !player.isDead) {
      try {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate(25);
        }
      } catch {
        // ignore
      }
      onTrigger();
    }
  };

  return (
    <div
      className="flex flex-col items-center pointer-events-auto select-none shrink-0"
      style={{ opacity, gap: Math.max(4, Math.round(5 * s)) }}
    >
      {/* Status Pill */}
      <div
        className={`px-2 py-0.5 rounded-md font-num font-bold uppercase tracking-wider border leading-none whitespace-nowrap ${
          isActive
            ? 'bg-[#F5A623] border-[#FFCA66] text-[#0B0F13]'
            : isReady
            ? 'bg-[#0B0F13]/90 border-[#F5A623]/60 text-[#F5A623]'
            : 'bg-[#0B0F13]/80 border-[#28313E] text-[#98A3B3]'
        }`}
        style={{ fontSize: labelFontSize }}
      >
        {isActive
          ? `${activeTimer.toFixed(1)}s`
          : isReady
          ? 'READY'
          : `${cooldownTimer.toFixed(1)}s`}
      </div>

      {/* Tactile Ability Trigger */}
      <button
        id="btn-active-ability"
        type="button"
        onPointerDown={handlePointerDown}
        disabled={!isReady && !isActive}
        aria-label={`Activate ${abilityDef.activeName}`}
        className={`relative rounded-xl flex items-center justify-center border-2 overflow-hidden transition-transform duration-100 ${
          isActive
            ? 'bg-[#F5A623]/25 border-[#F5A623]'
            : isReady
            ? 'bg-[#141921]/92 border-[#F5A623]/80 active:scale-95 cursor-pointer'
            : 'bg-[#0E1218]/85 border-[#28313E] cursor-not-allowed opacity-75'
        } backdrop-blur-sm shadow-lg`}
        style={{ width: btnSize, height: btnSize }}
      >
        {!isReady && (
          <div
            className="absolute inset-0 bg-[#0B0F13]/82 pointer-events-none"
            style={{
              clipPath: `polygon(50% 50%, 50% 0%, ${
                cdRatio > 0.125 ? '100% 0%,' : ''
              }${cdRatio > 0.375 ? '100% 100%,' : ''}${
                cdRatio > 0.625 ? '0% 100%,' : ''
              }${cdRatio > 0.875 ? '0% 0%,' : ''}${
                50 + Math.cos(cdRatio * Math.PI * 2 - Math.PI / 2) * 60
              }% ${50 + Math.sin(cdRatio * Math.PI * 2 - Math.PI / 2) * 60}%)`,
            }}
          />
        )}

        <div className="relative z-10 pointer-events-none">
          <SnakeAvatar
            avatarId={avatarId}
            size={avatarSize}
            showBorder={false}
            showBadge={false}
            showGlow={false}
            rounded="xl"
          />
        </div>

        {!isReady && (
          <span
            className="absolute inset-0 z-20 flex items-center justify-center font-num font-bold text-[#F1F3F5] bg-[#0B0F13]/45"
            style={{ fontSize: Math.max(12, Math.round(14 * s)) }}
          >
            {Math.ceil(cooldownTimer)}
          </span>
        )}
      </button>

      {/* Crisp Ability Name Label */}
      <span
        className="font-display font-bold uppercase tracking-wider text-center truncate leading-tight"
        style={{
          maxWidth: labelMaxW,
          fontSize: labelFontSize,
          color: isReady || isActive ? '#F1F3F5' : '#98A3B3',
        }}
      >
        {abilityDef.activeName}
      </span>
    </div>
  );
};
