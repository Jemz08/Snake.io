import React, { useState, useRef, useEffect } from 'react';
import { Flame } from 'lucide-react';
import { Snake } from '../types';

interface BoostButtonProps {
  player: Snake | null;
  onBoostStart: () => void;
  onBoostEnd: () => void;
  scale?: number;
  opacity?: number;
}

/**
 * Tactile Hold-to-Boost Trigger (Replaces weapon FireControl).
 * Uses Pointer Capture so thumb drift never drops boost unexpectedly.
 */
export const BoostButton: React.FC<BoostButtonProps> = ({
  player,
  onBoostStart,
  onBoostEnd,
  scale = 1.0,
  opacity = 0.94,
}) => {
  const [holding, setHolding] = useState(false);
  const pointerIdRef = useRef<number | null>(null);

  const canBoost =
    !!player &&
    !player.isDead &&
    player.length > 8 &&
    !(player.stunTimer && player.stunTimer > 0) &&
    !(player.empDisruptTimer && player.empDisruptTimer > 0);
  const isBoosting = holding || !!player?.isBoosting;

  useEffect(() => {
    const release = (e: PointerEvent) => {
      if (pointerIdRef.current === e.pointerId) {
        pointerIdRef.current = null;
        setHolding(false);
        onBoostEnd();
      }
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
  }, [onBoostEnd]);

  const s = Math.max(0.65, Math.min(1.45, scale));
  const btnSize = Math.round(56 * s);
  const iconSize = Math.round(22 * s);
  const labelFontSize = Math.max(10, Math.round(11 * s));

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canBoost) return;
    pointerIdRef.current = e.pointerId;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setHolding(true);
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(12);
      }
    } catch {
      // ignore
    }
    onBoostStart();
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (pointerIdRef.current === e.pointerId) {
      pointerIdRef.current = null;
      setHolding(false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      onBoostEnd();
    }
  };

  return (
    <div
      className="flex flex-col items-center pointer-events-auto select-none shrink-0"
      style={{ opacity, gap: 5 }}
    >
      <button
        id="btn-boost-control"
        type="button"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label="Hold to boost"
        className="relative rounded-full flex items-center justify-center backdrop-blur-md transition-[transform,background-color,border-color] duration-100 ease-out cursor-pointer touch-none"
        style={{
          width: btnSize,
          height: btnSize,
          backgroundColor: !canBoost
            ? 'rgba(10, 13, 18, 0.72)'
            : isBoosting
            ? '#E8A32A'
            : 'rgba(17, 22, 30, 0.84)',
          border: `1px solid ${
            !canBoost
              ? 'rgba(232, 238, 246, 0.08)'
              : isBoosting
              ? '#F5B43D'
              : 'rgba(232, 238, 246, 0.18)'
          }`,
          transform: holding ? 'scale(0.92)' : 'scale(1)',
          opacity: canBoost ? 1 : 0.45,
        }}
      >
        <Flame
          size={iconSize}
          strokeWidth={1.9}
          className={isBoosting ? 'text-[#0A0D12]' : 'text-[#E8A32A]'}
        />
      </button>

      <span
        className="font-medium leading-tight pointer-events-none"
        style={{
          fontSize: labelFontSize,
          color: isBoosting ? '#E8A32A' : '#99A4B3',
        }}
      >
        Boost
      </span>
    </div>
  );
};
