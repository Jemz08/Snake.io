import React, { useState, useEffect, useRef } from 'react';
import { WeaponType } from '../types';
import { Crosshair } from 'lucide-react';
import { WeaponArtwork } from './ui/OrdnancePrimitives';

interface FireControlProps {
  weapon: WeaponType;
  ammo: number;
  targetLocked?: boolean;
  onAim: (angle: number, isAiming: boolean) => void;
  onFire: () => void;
  onBoostStart: () => void;
  onBoostEnd: () => void;
  padScale?: number;
  padOpacity?: number;
  boostScale?: number;
  boostOpacity?: number;
}

/**
 * Scale-accurate Boost + Laser Aim & Fire controls.
 * Computes true layout footprint from scale so controls never overlap at any HUD setting.
 */
export const FireControl: React.FC<FireControlProps> = ({
  weapon,
  ammo,
  targetLocked = false,
  onAim,
  onBoostStart,
  onBoostEnd,
  padScale = 1.0,
  padOpacity = 0.95,
  boostScale = 1.0,
  boostOpacity = 0.95,
}) => {
  const [isAiming, setIsAiming] = useState(false);
  const [aimAngle, setAimAngle] = useState(0);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isBoosting, setIsBoosting] = useState(false);

  const padRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const boostPointerIdRef = useRef<number | null>(null);

  const bScale = Math.max(0.6, Math.min(1.5, boostScale));
  const pScale = Math.max(0.6, Math.min(1.5, padScale));

  const boostSize = Math.round(52 * bScale);
  const boostIconSize = Math.round(28 * bScale);
  const boostLabelSize = Math.max(10, Math.round(11 * bScale));

  const padSize = Math.round(92 * pScale);
  const knobSize = Math.round(44 * pScale);
  const weaponIconSize = Math.round(22 * pScale);
  const padLabelSize = Math.max(10, Math.round(11 * pScale));

  const groupGap = Math.max(12, Math.round(14 * Math.max(bScale, pScale)));

  const triggerHaptic = (ms: number = 15) => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  };

  const updateKnobAndAim = (clientX: number, clientY: number, active: boolean) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);
    const maxRadius = rect.width * 0.36;

    const angle = Math.atan2(dy, dx);
    const clampedDist = Math.min(dist, maxRadius);

    setKnobPos({
      x: Math.cos(angle) * clampedDist,
      y: Math.sin(angle) * clampedDist,
    });
    setAimAngle(angle);
    setIsAiming(active);
    onAim(angle, active);
  };

  const handlePadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!weapon || ammo <= 0) return;
    e.preventDefault();
    activePointerIdRef.current = e.pointerId;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    updateKnobAndAim(e.clientX, e.clientY, true);
    triggerHaptic(20);
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateKnobAndAim(e.clientX, e.clientY, true);
  };

  const handlePadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current === e.pointerId) {
      e.preventDefault();
      activePointerIdRef.current = null;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setIsAiming(false);
      setKnobPos({ x: 0, y: 0 });
      onAim(aimAngle, false);
    }
  };

  const handleBoostDown = (e: React.PointerEvent) => {
    e.preventDefault();
    boostPointerIdRef.current = e.pointerId;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setIsBoosting(true);
    triggerHaptic(15);
    onBoostStart();
  };

  const handleBoostUp = (e: React.PointerEvent) => {
    e.preventDefault();
    if (boostPointerIdRef.current === e.pointerId) {
      boostPointerIdRef.current = null;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setIsBoosting(false);
      onBoostEnd();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
        setIsBoosting(true);
        onBoostStart();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        setIsBoosting(false);
        onBoostEnd();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [onBoostStart, onBoostEnd]);

  const deg = Math.round(((aimAngle * 180) / Math.PI + 360) % 360);
  const hasAmmo = !!weapon && ammo > 0;

  return (
    <div
      id="fire-control-group"
      className="flex items-end select-none touch-none shrink-0"
      style={{ gap: groupGap }}
    >
      {/* Boost Trigger */}
      <div
        className="flex flex-col items-center shrink-0"
        style={{ opacity: boostOpacity, gap: 4 }}
      >
        <button
          id="btn-boost"
          type="button"
          onPointerDown={handleBoostDown}
          onPointerUp={handleBoostUp}
          onPointerCancel={handleBoostUp}
          aria-label="Boost thrusters"
          className={`chamfer-sm flex items-center justify-center border transition-transform duration-100 backdrop-blur-sm ${
            isBoosting
              ? 'bg-[#E8A32A] border-[rgba(255,224,150,0.6)] scale-95'
              : 'bg-[#11161E]/86 border-[rgba(232,238,246,0.16)] active:scale-95'
          }`}
          style={{ width: boostSize, height: boostSize }}
        >
          <WeaponArtwork weapon="boost" size={boostIconSize} />
        </button>
        <span
          className="font-medium text-[#99A4B3] leading-none whitespace-nowrap"
          style={{ fontSize: boostLabelSize }}
        >
          Boost
        </span>
      </div>

      {/* Turret Aim & Fire Pad */}
      <div
        className="flex flex-col items-center shrink-0"
        style={{ opacity: padOpacity, gap: 4 }}
      >
        {hasAmmo && (targetLocked || isAiming) && (
          <div
            id="laser-aim-status-badge"
            className={`px-2 py-0.5 rounded font-num font-medium flex items-center gap-1 border leading-none whitespace-nowrap ${
              targetLocked
                ? 'bg-[#E04F54] border-[rgba(255,255,255,0.4)] text-white'
                : 'bg-[#0A0D12]/88 border-[rgba(232,163,42,0.5)] text-[#E8A32A]'
            }`}
            style={{ fontSize: padLabelSize }}
          >
            <Crosshair className="w-2.5 h-2.5 shrink-0" strokeWidth={1.75} />
            <span>{targetLocked ? 'Lock' : `${deg}°`}</span>
          </div>
        )}

        <div
          id="pad-laser-aim"
          ref={padRef}
          onPointerDown={handlePadPointerDown}
          onPointerMove={handlePadPointerMove}
          onPointerUp={handlePadPointerUp}
          onPointerCancel={handlePadPointerUp}
          className={`relative rounded-full border flex items-center justify-center transition-colors cursor-grab active:cursor-grabbing backdrop-blur-sm ${
            !hasAmmo
              ? 'bg-[#0A0D12]/65 border-[rgba(232,238,246,0.08)] opacity-55'
              : targetLocked
              ? 'bg-[rgba(224,79,84,0.18)] border-[#E04F54]'
              : isAiming
              ? 'bg-[rgba(232,163,42,0.12)] border-[#E8A32A]'
              : 'bg-[#0A0D12]/78 border-[rgba(232,238,246,0.16)]'
          }`}
          style={{ width: padSize, height: padSize }}
        >
          {/* Quiet Optical Hairline Reticle */}
          <div className="absolute inset-2.5 rounded-full border border-dashed border-[rgba(232,238,246,0.12)] pointer-events-none" />
          <div className="absolute w-full h-px bg-[rgba(232,238,246,0.10)] pointer-events-none" />
          <div className="absolute h-full w-px bg-[rgba(232,238,246,0.10)] pointer-events-none" />

          {/* Bearing Needle */}
          {hasAmmo && (
            <div
              className="absolute inset-0 pointer-events-none flex items-center justify-center"
              style={{ transform: `rotate(${aimAngle}rad)` }}
            >
              <div
                className={`absolute right-1.5 h-0.5 rounded-full ${
                  targetLocked ? 'bg-[#E04F54]' : 'bg-[#E8A32A]'
                }`}
                style={{ width: Math.max(12, Math.round(16 * pScale)) }}
              />
            </div>
          )}

          {/* Turret Thumb Knob */}
          <div
            id="pad-laser-knob"
            className={`rounded-full border flex flex-col items-center justify-center pointer-events-none ${
              !hasAmmo
                ? 'bg-[#11161E] border-[rgba(232,238,246,0.10)] text-[#6B7687]'
                : targetLocked
                ? 'bg-[#E04F54] border-white text-white'
                : isAiming
                ? 'bg-[#E8A32A] border-[rgba(255,224,150,0.8)] text-[#0A0D12]'
                : 'bg-[#19202B] border-[rgba(232,238,246,0.22)] text-[#EEF2F7]'
            }`}
            style={{
              width: knobSize,
              height: knobSize,
              transform: `translate3d(${knobPos.x}px, ${knobPos.y}px, 0)`,
            }}
          >
            {weapon ? (
              <WeaponArtwork weapon={weapon} size={weaponIconSize} />
            ) : (
              <Crosshair className="w-4 h-4 opacity-50" strokeWidth={1.75} />
            )}
            {hasAmmo && (
              <span
                className="font-num font-medium leading-none mt-0.5"
                style={{ fontSize: Math.max(9, Math.round(10 * pScale)) }}
              >
                {ammo}
              </span>
            )}
          </div>
        </div>

        <span
          className="font-medium text-[#99A4B3] leading-none whitespace-nowrap"
          style={{ fontSize: padLabelSize }}
        >
          Aim &amp; fire
        </span>
      </div>
    </div>
  );
};
