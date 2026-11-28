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
 * Scale-accurate Active Ability Trigger.
 * Displays the true 3D head portrait for all 16 classes (including Phantom).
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
  const btnSize = Math.round(52 * s);
  const avatarSize = Math.round(30 * s);
  const labelMaxW = Math.max(68, Math.round(80 * s));
  const labelFontSize = Math.max(10, Math.round(11 * s));

  const avatarId = archetype === 'blackhole' ? 'void' : archetype;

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
      style={{ opacity, gap: 4 }}
    >
      {/* Status readout */}
      <div
        className={`px-2 py-0.5 rounded font-num font-medium border leading-none whitespace-nowrap ${
          isActive
            ? 'bg-[#E8A32A] border-[rgba(255,224,150,0.6)] text-[#0A0D12]'
            : isReady
            ? 'bg-[#0A0D12]/86 border-[rgba(232,163,42,0.5)] text-[#E8A32A]'
            : 'bg-[#0A0D12]/78 border-[rgba(232,238,246,0.08)] text-[#99A4B3]'
        }`}
        style={{ fontSize: labelFontSize }}
      >
        {isActive
          ? `${activeTimer.toFixed(1)}s`
          : isReady
          ? 'Ready'
          : `${cooldownTimer.toFixed(1)}s`}
      </div>

      {/* Chamfered Ability Trigger */}
      <button
        id="btn-active-ability"
        type="button"
        onPointerDown={handlePointerDown}
        disabled={!isReady && !isActive}
        aria-label={`Activate ${abilityDef.activeName}`}
        className={`relative chamfer-sm flex items-center justify-center border overflow-hidden transition-transform duration-100 backdrop-blur-sm ${
          isActive
            ? 'bg-[rgba(232,163,42,0.22)] border-[#E8A32A]'
            : isReady
            ? 'bg-[#11161E]/88 border-[rgba(232,163,42,0.65)] active:scale-95 cursor-pointer'
            : 'bg-[#0A0D12]/80 border-[rgba(232,238,246,0.10)] cursor-not-allowed opacity-75'
        }`}
        style={{ width: btnSize, height: btnSize }}
      >
        {!isReady && (
          <div
            className="absolute inset-0 bg-[#0A0D12]/82 pointer-events-none"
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
            rounded="md"
          />
        </div>

        {!isReady && (
          <span
            className="absolute inset-0 z-20 flex items-center justify-center font-num font-medium text-[#EEF2F7] bg-[#0A0D12]/48"
            style={{ fontSize: Math.max(12, Math.round(14 * s)) }}
          >
            {Math.ceil(cooldownTimer)}
          </span>
        )}
      </button>

      {/* Sentence-case ability name */}
      <span
        className="font-medium text-center truncate leading-tight"
        style={{
          maxWidth: labelMaxW,
          fontSize: labelFontSize,
          color: isReady || isActive ? '#EEF2F7' : '#99A4B3',
        }}
      >
        {abilityDef.activeName}
      </span>
    </div>
  );
};
