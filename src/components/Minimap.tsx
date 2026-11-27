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

      sweepAngleRef.current = (sweepAngleRef.current + 0.045) % (Math.PI * 2);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = mapSize;
      const s = size / worldSize;
      const center = size / 2;

      // Matte Ordnance Bay scope bed
      ctx.fillStyle = 'rgba(11, 15, 19, 0.92)';
      ctx.fillRect(0, 0, size, size);

      // Steel concentric range rings
      ctx.strokeStyle = 'rgba(152, 163, 179, 0.16)';
      ctx.lineWidth = 1;
      [0.28, 0.56, 0.88].forEach((pct) => {
        ctx.beginPath();
        ctx.arc(center, center, (size / 2) * pct, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Crosshair Axes
      ctx.beginPath();
      ctx.moveTo(center, 4);
      ctx.lineTo(center, size - 4);
      ctx.moveTo(4, center);
      ctx.lineTo(size - 4, center);
      ctx.stroke();

      // Hazard Amber radar sweep
      const sweepAngle = sweepAngleRef.current;
      const sweepRadius = (size / 2) * 0.92;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.lineTo(center + Math.cos(sweepAngle) * sweepRadius, center + Math.sin(sweepAngle) * sweepRadius);
      ctx.strokeStyle = 'rgba(245, 166, 35, 0.65)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, sweepRadius, sweepAngle - 0.4, sweepAngle);
      ctx.closePath();
      ctx.fillStyle = 'rgba(245, 166, 35, 0.09)';
      ctx.fill();
      ctx.restore();

      // Obstacles
      for (const obs of obstacles) {
        const ox = obs.x * s;
        const oy = obs.y * s;
        ctx.fillStyle = 'rgba(40, 49, 62, 0.9)';
        ctx.strokeStyle = 'rgba(152, 163, 179, 0.5)';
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

      // Shield cells
      ctx.fillStyle = '#38BDF8';
      for (const sh of shields) {
        ctx.beginPath();
        ctx.arc(sh.x * s, sh.y * s, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Weapon crates
      for (const loot of loots) {
        const cfg = WEAPONS[loot.type];
        ctx.fillStyle = cfg ? cfg.color : '#F5A623';
        ctx.fillRect(loot.x * s - 2, loot.y * s - 2, 4, 4);
      }

      // Hostile snakes
      for (const sn of snakes) {
        if (sn.isDead || sn.isPlayer) continue;
        const sx = sn.x * s;
        const sy = sn.y * s;
        const isArmed = !!sn.weapon;
        const blipRadius = isArmed ? 3.2 : 2.3;
        ctx.fillStyle = isArmed ? '#E5484D' : '#F5A623';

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

      // Player heading arrow
      if (player && !player.isDead) {
        const px = player.x * s;
        const py = player.y * s;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(player.angle);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(5.5, 0);
        ctx.lineTo(-4, -3.8);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 3.8);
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
      className="relative rounded-xl overflow-hidden border border-[#333F50] bg-[#0B0F13]/90 shadow-xl pointer-events-auto shrink-0 transition-[width,height] duration-200"
      style={{ width: mapSize, height: mapSize, opacity }}
    >
      <canvas ref={canvasRef} width={mapSize} height={mapSize} className="block w-full h-full" />

      {/* Top Overlay Header */}
      <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 pointer-events-none">
        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0B0F13]/85 border border-[#28313E] font-num text-[9px] font-bold text-[#F1F3F5] leading-none">
          <Radio className="w-2.5 h-2.5 text-[#F5A623]" />
          <span>{activeEnemies}</span>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-label={isExpanded ? 'Minimize Radar' : 'Expand Radar'}
          title={isExpanded ? 'Minimize Radar' : 'Expand Radar'}
          className="pointer-events-auto w-6 h-6 rounded-md bg-[#141921]/90 border border-[#333F50] text-[#98A3B3] hover:text-white flex items-center justify-center cursor-pointer"
        >
          {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
        </button>
      </div>

      {/* Expanded Legend */}
      {isExpanded && (
        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-[#0B0F13]/85 border border-[#28313E] font-num text-[9px] text-[#98A3B3] pointer-events-none">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" /> You
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E5484D] inline-block" /> Armed
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] inline-block" /> Shield
          </span>
        </div>
      )}
    </div>
  );
};
