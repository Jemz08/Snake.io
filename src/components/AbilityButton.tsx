import React, { useState, useEffect, useRef } from 'react';
import { Snake } from '../types';
import { getSnakeAbilityConfig } from '../game/abilities/abilityConfig';
import { SkillIcon } from './ui/OrdnancePrimitives';

interface AbilityButtonProps {
  player: Snake | null;
  onTrigger: () => void;
  scale?: number;
  opacity?: number;
}

/**
 * Primary Signature Ability Control — Apple-design precision:
 * Instant pointer-down press scale (100ms ease-out), unique per-snake SkillIcon,
 * GPU-friendly circular SVG cooldown / active duration ring, ready-state settle pop,
 * and mobile haptic confirmation without obstructing arena sightlines.
 */
export const AbilityButton: React.FC<AbilityButtonProps> = ({
  player,
  onTrigger,
  scale = 1.0,
  opacity = 0.96,
}) => {
  const [pressed, setPressed] = useState(false);
  const [justReady, setJustReady] = useState(false);
  const wasReadyRef = useRef(true);

  const archetype = player?.archetype || 'cyber';
  const cfg = getSnakeAbilityConfig(archetype);
  const cooldownTimer = player?.abilityCooldownTimer || 0;
  const activeTimer = player?.abilityActiveTimer || 0;
  const isReady = cooldownTimer <= 0 && !player?.isDead;
  const isActive = activeTimer > 0;

  // Brief celebratory settle ring once when cooldown finishes
  useEffect(() => {
    if (isReady && !wasReadyRef.current) {
      setJustReady(true);
      const t = setTimeout(() => setJustReady(false), 320);
      wasReadyRef.current = true;
      return () => clearTimeout(t);
    }
    wasReadyRef.current = isReady;
  }, [isReady]);

  if (!player) return null;

  const s = Math.max(0.65, Math.min(1.45, scale));
  const btnSize = Math.round(68 * s);
  const iconSize = Math.round(26 * s);
  const labelFontSize = Math.max(10, Math.round(11 * s));

  const ringR = btnSize / 2 - 4;
  const circumference = 2 * Math.PI * ringR;
  const progressRatio = isActive
    ? Math.max(0, Math.min(1, activeTimer / Math.max(0.1, cfg.params.duration)))
    : isReady
    ? 1
    : Math.max(0, Math.min(1, 1 - cooldownTimer / Math.max(0.1, cfg.params.cooldown)));
  const dashOffset = circumference * (1 - progressRatio);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isReady) return;
    setPressed(true);
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(22);
      }
    } catch {
      // ignore
    }
    onTrigger();
  };

  const handlePointerRelease = () => {
    if (pressed) setPressed(false);
  };

  return (
    <div
      className="flex flex-col items-center pointer-events-auto select-none shrink-0"
      style={{ opacity, gap: 5 }}
    >
      {/* Circular Precision Skill Trigger */}
      <button
        id="btn-active-ability"
        type="button"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerRelease}
        onPointerCancel={handlePointerRelease}
        onPointerLeave={handlePointerRelease}
        disabled={!isReady && !isActive}
        aria-label={`Activate ${cfg.activeName}`}
        className={`relative rounded-full flex items-center justify-center backdrop-blur-md transition-[transform,background-color,border-color] duration-100 ease-out ${
          isReady ? 'cursor-pointer' : 'cursor-default'
        }`}
        style={{
          width: btnSize,
          height: btnSize,
          backgroundColor: isActive
            ? `${cfg.themeColor}2E`
            : isReady
            ? 'rgba(17, 22, 30, 0.86)'
            : 'rgba(10, 13, 18, 0.78)',
          border: `1px solid ${
            isActive
              ? cfg.themeColor
              : isReady
              ? 'rgba(232, 238, 246, 0.22)'
              : 'rgba(232, 238, 246, 0.08)'
          }`,
          transform: pressed
            ? 'scale(0.92)'
            : justReady
            ? 'scale(1.06)'
            : 'scale(1)',
        }}
      >
        {/* SVG Circular Progress / Cooldown Ring */}
        <svg
          width={btnSize}
          height={btnSize}
          viewBox={`0 0 ${btnSize} ${btnSize}`}
          className="absolute inset-0 -rotate-90 pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx={btnSize / 2}
            cy={btnSize / 2}
            r={ringR}
            fill="none"
            stroke="rgba(232, 238, 246, 0.10)"
            strokeWidth={3}
          />
          <circle
            cx={btnSize / 2}
            cy={btnSize / 2}
            r={ringR}
            fill="none"
            stroke={isActive ? '#FFFFFF' : isReady ? cfg.themeColor : 'rgba(232, 238, 246, 0.34)'}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>

        {/* Unique Skill Emblem or Cooldown Countdown */}
        <div className="relative z-10 flex flex-col items-center justify-center pointer-events-none">
          {!isReady && !isActive ? (
            <span
              className="font-num font-medium text-[#EEF2F7] leading-none"
              style={{ fontSize: Math.max(14, Math.round(16 * s)) }}
            >
              {cooldownTimer < 1 ? cooldownTimer.toFixed(1) : Math.ceil(cooldownTimer)}
            </span>
          ) : (
            <SkillIcon
              iconKey={cfg.iconKey}
              size={iconSize}
              color={isActive ? '#FFFFFF' : cfg.themeColor}
            />
          )}
        </div>

        {/* Desktop Hotkey Hint (hidden on narrow touch screens) */}
        <span className="hidden md:inline-flex items-center justify-center absolute -top-1.5 -right-1 w-5 h-5 rounded-full bg-[#0A0D12] border border-[rgba(232,238,246,0.18)] font-num text-[10px] font-medium text-[#99A4B3] pointer-events-none">
          E
        </span>
      </button>

      {/* Compact Skill Name + Active Timer */}
      <div className="flex flex-col items-center leading-tight pointer-events-none">
        <span
          className="font-medium text-center truncate"
          style={{
            maxWidth: Math.max(76, Math.round(92 * s)),
            fontSize: labelFontSize,
            color: isActive ? cfg.themeColor : isReady ? '#EEF2F7' : '#99A4B3',
          }}
        >
          {isActive ? `${activeTimer.toFixed(1)}s` : cfg.activeName}
        </span>
      </div>
    </div>
  );
};
