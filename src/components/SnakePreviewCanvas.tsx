import React, { useRef, useEffect } from 'react';
import { SkinDef, Snake } from '../types';
import { GameRenderer } from '../game/GameRenderer';

interface SnakePreviewCanvasProps {
  skin: SkinDef;
  weaponType?: 'grenade' | 'pistol' | 'ar' | 'sniper' | null;
  width?: number;
  height?: number;
  frameless?: boolean;
}

export const SnakePreviewCanvas: React.FC<SnakePreviewCanvasProps> = ({
  skin,
  weaponType = 'ar',
  width = 360,
  height = 148,
  frameless = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let time = 0;
    const renderer = new GameRenderer(ctx);
    renderer.setViewport(width / 2, height / 2, width + 400, height + 400);

    const render = () => {
      time += 0.036;
      ctx.clearRect(0, 0, width, height);

      if (!frameless) {
        // Quiet matte pit floor for modal inspectors
        ctx.fillStyle = '#0A0D12';
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = 'rgba(232, 238, 246, 0.05)';
        ctx.lineWidth = 1;
        const step = 32;
        for (let x = 0; x < width; x += step) {
          ctx.beginPath();
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, height);
          ctx.stroke();
        }
        for (let y = 0; y < height; y += step) {
          ctx.beginPath();
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(width, y + 0.5);
          ctx.stroke();
        }
      } else {
        // Subtle grounded circular floor ring under the centerpiece 3D snake on the open lobby stage
        const cx = width * 0.52;
        const cy = height * 0.52;
        const rx = Math.min(width * 0.42, 210);
        const ry = Math.min(height * 0.36, 78);

        ctx.save();
        ctx.strokeStyle = 'rgba(232, 238, 246, 0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(232, 163, 42, 0.14)';
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Generate gracefully slithering 3D armored serpent scaled cleanly to stage size
      const segmentCount = frameless ? 18 : 14;
      const spacing = frameless ? Math.min(16, Math.max(12, width / 29)) : 14;
      const segments = [];
      const headX = frameless ? width * 0.72 : width * 0.62;
      const centerY = height * 0.5;
      const waveAmp = frameless ? Math.min(28, height * 0.18) : Math.min(18, height * 0.15);

      for (let i = 0; i < segmentCount; i++) {
        const offset = i * spacing;
        const wave = Math.sin(time * 2 - i * 0.42) * waveAmp;
        const x = headX - offset;
        const y = centerY + wave;
        const angle = i === 0 ? Math.cos(time * 2) * 0.32 : Math.atan2(wave, spacing);
        segments.push({ x, y, angle });
      }

      const mockSnake: Snake = {
        id: 'preview',
        name: skin.name,
        isPlayer: true,
        skinId: skin.id,
        archetype: skin.archetype,
        x: segments[0].x,
        y: segments[0].y,
        angle: segments[0].angle,
        targetAngle: segments[0].angle,
        speed: 3,
        baseSpeed: 3,
        boostSpeed: 6,
        length: frameless ? 28 : segmentCount,
        targetLength: frameless ? 28 : segmentCount,
        score: 1200,
        kills: 3,
        hp: 100,
        maxHp: 100,
        isDead: false,
        segments,
        weapon: weaponType,
        ammo: 15,
        lastFireTime: 0,
        isBoosting: false,
        color: skin.primaryColor,
        accentColor: skin.accentColor,
      };

      renderer.drawSnake(mockSnake);
      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [skin, weaponType, width, height, frameless]);

  if (frameless) {
    return (
      <div className="relative w-full flex items-center justify-center overflow-visible">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="block w-full h-auto"
          style={{ aspectRatio: `${width}/${height}`, maxHeight: `${height}px` }}
        />
      </div>
    );
  }

  return (
    <div className="relative ob-panel-inset overflow-hidden w-full flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="block w-full h-auto"
        style={{ aspectRatio: `${width}/${height}`, maxHeight: `${height}px` }}
      />
    </div>
  );
};
