import React, { useRef, useEffect, useState } from 'react';
import { Snake, LootItem, MapObstacle, ShieldPowerup } from '../types';
import { WEAPONS } from '../utils/weapons';
import { Maximize2, Minimize2, Radio } from 'lucide-react';

interface MinimapProps {
  worldSize: number;
  player: Snake | null;
  snakes: Snake[];
  loots: LootItem[];
  obstacles?: MapObstacle[];
  shields?: ShieldPowerup[];
  scale?: number;
  opacity?: number;
}

export const Minimap: React.FC<MinimapProps> = ({
  worldSize,
  player,
  snakes,
  loots,
  obstacles = [],
  shields = [],
  scale = 1.0,
  opacity = 0.95,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const sweepAngleRef = useRef(0);

  const clampedScale = Math.max(0.65, Math.min(1.4, scale));
  const mapSize = Math.round((isExpanded ? 168 : 104) * clampedScale);

  useEffect(() => {
    let animId: number;
    let lastRenderTime = 0;

    const render = (time: number) => {
      if (time - lastRenderTime < 32) {
        animId = requestAnimationFrame(render);
        return;
      }
      lastRenderTime = time;

      sweepAngleRef.current = (sweepAngleRef.current + 0.04) % (Math.PI * 2);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = mapSize;
      const s = size / worldSize;
      const center = size / 2;

      ctx.fillStyle = 'rgba(10, 13, 18, 0.90)';
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = 'rgba(232, 238, 246, 0.08)';
      ctx.lineWidth = 1;
      [0.3, 0.6, 0.9].forEach((pct) => {
        ctx.beginPath();
        ctx.arc(center, center, (size / 2) * pct, 0, Math.PI * 2);
        ctx.stroke();
      });

      ctx.beginPath();
      ctx.moveTo(center, 4);
      ctx.lineTo(center, size - 4);
      ctx.moveTo(4, center);
      ctx.lineTo(size - 4, center);
      ctx.stroke();

      // Subtle Forged Gold radar sweep
      const sweepAngle = sweepAngleRef.current;
      const sweepRadius = (size / 2) * 0.92;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.lineTo(center + Math.cos(sweepAngle) * sweepRadius, center + Math.sin(sweepAngle) * sweepRadius);
      ctx.strokeStyle = 'rgba(232, 163, 42, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, sweepRadius, sweepAngle - 0.36, sweepAngle);
      ctx.closePath();
      ctx.fillStyle = 'rgba(232, 163, 42, 0.07)';
      ctx.fill();
      ctx.restore();

      for (const obs of obstacles) {
        const ox = obs.x * s;
        const oy = obs.y * s;
        ctx.fillStyle = 'rgba(33, 42, 56, 0.9)';
        ctx.strokeStyle = 'rgba(153, 164, 179, 0.35)';
        ctx.lineWidth = 1;

        if (obs.shape === 'circle' && obs.radius) {
          const r = Math.max(2, obs.radius * s);
          ctx.beginPath();
          ctx.arc(ox, oy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (obs.shape === 'rect' && obs.width && obs.height) {
          const w = Math.max(3, obs.width * s);
          const h = Math.max(3, obs.height * s);
          ctx.save();
          ctx.translate(ox, oy);
          if (obs.rotation) ctx.rotate(obs.rotation);
          ctx.fillRect(-w / 2, -h / 2, w, h);
          ctx.strokeRect(-w / 2, -h / 2, w, h);
          ctx.restore();
        }
      }

      ctx.fillStyle = '#4DA6E8';
      for (const sh of shields) {
        ctx.beginPath();
        ctx.arc(sh.x * s, sh.y * s, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const loot of loots) {
        const cfg = WEAPONS[loot.type];
        ctx.fillStyle = cfg ? cfg.color : '#E8A32A';
        ctx.fillRect(loot.x * s - 1.5, loot.y * s - 1.5, 3, 3);
      }

      for (const sn of snakes) {
        if (sn.isDead || sn.isPlayer) continue;
        const sx = sn.x * s;
        const sy = sn.y * s;
        const isArmed = !!sn.weapon;
        const blipRadius = isArmed ? 3 : 2.1;
        ctx.fillStyle = isArmed ? '#E04F54' : '#E8A32A';

        ctx.beginPath();
        if (isArmed) {
          ctx.moveTo(sx, sy - blipRadius);
          ctx.lineTo(sx + blipRadius, sy);
          ctx.lineTo(sx, sy + blipRadius);
          ctx.lineTo(sx - blipRadius, sy);
          ctx.closePath();
        } else {
          ctx.arc(sx, sy, blipRadius, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      if (player && !player.isDead) {
        const px = player.x * s;
        const py = player.y * s;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(player.angle);
        ctx.fillStyle = '#EEF2F7';
        ctx.beginPath();
        ctx.moveTo(5.2, 0);
        ctx.lineTo(-3.8, -3.5);
        ctx.lineTo(-1.8, 0);
        ctx.lineTo(-3.8, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [worldSize, player, snakes, loots, obstacles, shields, mapSize, isExpanded]);

  const activeEnemies = snakes.filter((s) => !s.isDead && !s.isPlayer).length;

  return (
    <div
      id="tactical-minimap"
      className="relative rounded-lg overflow-hidden border border-[rgba(232,238,246,0.12)] bg-[#0A0D12]/88 pointer-events-auto shrink-0"
      style={{ width: mapSize, height: mapSize, opacity }}
    >
      <canvas ref={canvasRef} width={mapSize} height={mapSize} className="block w-full h-full" />

      <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 pointer-events-none">
        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0A0D12]/84 font-num text-[10px] text-[#99A4B3] leading-none">
          <Radio className="w-2.5 h-2.5 text-[#E8A32A]" strokeWidth={1.75} />
          <span>{activeEnemies}</span>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-label={isExpanded ? 'Minimize radar' : 'Expand radar'}
          title={isExpanded ? 'Minimize radar' : 'Expand radar'}
          className="pointer-events-auto w-6 h-6 rounded bg-[#11161E]/88 border border-[rgba(232,238,246,0.12)] text-[#99A4B3] hover:text-[#EEF2F7] flex items-center justify-center cursor-pointer transition-colors"
        >
          {isExpanded ? (
            <Minimize2 className="w-3 h-3" strokeWidth={1.75} />
          ) : (
            <Maximize2 className="w-3 h-3" strokeWidth={1.75} />
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-[#0A0D12]/88 font-num text-[10px] text-[#99A4B3] pointer-events-none">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EEF2F7] inline-block" /> You
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E04F54] inline-block" /> Armed
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4DA6E8] inline-block" /> Shield
          </span>
        </div>
      )}
    </div>
  );
};
