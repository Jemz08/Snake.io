import React, { useRef, useState, useEffect, useCallback } from 'react';

interface VirtualJoystickProps {
  onMove: (angle: number) => void;
  isFloating?: boolean;
  scale?: number;
  opacity?: number;
}

/**
 * Scale-accurate 1:1 Virtual Steering Joystick.
 * Keeps floating touch zones un-transformed so steering tracks the thumb seamlessly.
 */
export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  onMove,
  isFloating = true,
  scale = 1.0,
  opacity = 0.9,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [basePos, setBasePos] = useState<{ x: number; y: number } | null>(null);

  const clampedScale = Math.max(0.6, Math.min(1.5, scale));
  const baseRadius = Math.round(52 * clampedScale);
  const baseDiameter = baseRadius * 2;
  const maxDistance = Math.round(36 * clampedScale);
  const knobSize = Math.round(44 * clampedScale);
  const innerRingSize = Math.round(34 * clampedScale);

  const updateKnob = useCallback(
    (clientX: number, clientY: number, anchorX: number, anchorY: number) => {
      const dx = clientX - anchorX;
      const dy = clientY - anchorY;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      if (isFloating && dist > maxDistance * 1.55) {
        const pullFactor = 0.25;
        const pullDx = (dist - maxDistance * 1.55) * Math.cos(angle) * pullFactor;
        const pullDy = (dist - maxDistance * 1.55) * Math.sin(angle) * pullFactor;
        setBasePos((prev) => (prev ? { x: prev.x + pullDx, y: prev.y + pullDy } : null));
      }

      const clampedDist = Math.min(dist, maxDistance);
      setKnobPos({
        x: Math.cos(angle) * clampedDist,
        y: Math.sin(angle) * clampedDist,
      });

      if (dist > 4) {
        onMove(angle);
      }
    },
    [isFloating, maxDistance, onMove]
  );

  const handlePointerDown = (e: React.PointerEvent) => {
    if (pointerIdRef.current !== null && pointerIdRef.current !== e.pointerId) {
      return;
    }
    pointerIdRef.current = e.pointerId;
    setActive(true);

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (isFloating) {
      setBasePos({ x: e.clientX, y: e.clientY });
      setKnobPos({ x: 0, y: 0 });
    } else if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      updateKnob(e.clientX, e.clientY, rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!active || pointerIdRef.current !== e.pointerId) return;

    if (isFloating && basePos) {
      updateKnob(e.clientX, e.clientY, basePos.x, basePos.y);
    } else if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      updateKnob(e.clientX, e.clientY, rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (pointerIdRef.current === e.pointerId) {
      pointerIdRef.current = null;
      setActive(false);
      setKnobPos({ x: 0, y: 0 });
      if (isFloating) setBasePos(null);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    const handleGlobalUp = (e: PointerEvent) => {
      if (pointerIdRef.current === e.pointerId) {
        pointerIdRef.current = null;
        setActive(false);
        setKnobPos({ x: 0, y: 0 });
        if (isFloating) setBasePos(null);
      }
    };
    window.addEventListener('pointerup', handleGlobalUp);
    window.addEventListener('pointercancel', handleGlobalUp);
    return () => {
      window.removeEventListener('pointerup', handleGlobalUp);
      window.removeEventListener('pointercancel', handleGlobalUp);
    };
  }, [isFloating]);

  const renderDial = () => (
    <>
      <div
        className={`w-full h-full rounded-full border flex items-center justify-center relative transition-colors duration-150 ${
          active
            ? 'bg-[#0A0D12]/80 border-[#E8A32A]'
            : 'bg-[#0A0D12]/62 border-[rgba(232,238,246,0.16)]'
        } backdrop-blur-sm`}
      >
        <div className="absolute w-full h-px bg-[rgba(232,238,246,0.10)] pointer-events-none" />
        <div className="absolute h-full w-px bg-[rgba(232,238,246,0.10)] pointer-events-none" />
        <div
          className="rounded-full border border-[rgba(232,238,246,0.10)] pointer-events-none"
          style={{ width: innerRingSize, height: innerRingSize }}
        />
      </div>

      <div
        className={`absolute left-1/2 top-1/2 rounded-full pointer-events-none flex items-center justify-center border transition-colors duration-100 ${
          active
            ? 'bg-[#E8A32A] border-[rgba(255,224,150,0.85)]'
            : 'bg-[#19202B] border-[rgba(232,238,246,0.22)]'
        }`}
        style={{
          width: knobSize,
          height: knobSize,
          marginLeft: -knobSize / 2,
          marginTop: -knobSize / 2,
          transform: `translate3d(${knobPos.x}px, ${knobPos.y}px, 0)`,
        }}
      >
        <div
          className={`rounded-full ${active ? 'bg-[#0A0D12]' : 'bg-[#E8A32A]'}`}
          style={{
            width: Math.max(8, Math.round(knobSize * 0.22)),
            height: Math.max(8, Math.round(knobSize * 0.22)),
          }}
        />
      </div>
    </>
  );

  if (isFloating) {
    return (
      <>
        <div
          id="floating-joystick-touch-zone"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="fixed left-0 bottom-0 w-[46vw] h-[68vh] touch-none select-none z-20 pointer-events-auto"
          style={{ touchAction: 'none' }}
        />

        {active && basePos && (
          <div
            id="floating-joystick-body"
            className="fixed pointer-events-none select-none z-40"
            style={{
              left: `${basePos.x - baseRadius}px`,
              top: `${basePos.y - baseRadius}px`,
              width: `${baseDiameter}px`,
              height: `${baseDiameter}px`,
              opacity,
            }}
          >
            {renderDial()}
          </div>
        )}
      </>
    );
  }

  return (
    <div
      id="virtual-joystick-container"
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative flex items-center justify-center select-none touch-none cursor-pointer shrink-0"
      style={{
        width: baseDiameter,
        height: baseDiameter,
        opacity,
      }}
    >
      {renderDial()}
    </div>
  );
};
