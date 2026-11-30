import React, { useRef, useEffect } from 'react';
import { SkinDef, Snake } from '../types';
import { GameRenderer } from '../game/GameRenderer';
import { getSettings } from '../utils/settings';

interface SnakePreviewCanvasProps {
  skin: SkinDef;
  width?: number;
  height?: number;
  frameless?: boolean;
}

export const SnakePreviewCanvas: React.FC<SnakePreviewCanvasProps> = ({
  skin,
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
        // Atmospheric dark stone pit with carved sanctum ring (zero cyber gridlines)
        const bgGrad = ctx.createRadialGradient(
          width * 0.52,
          height * 0.5,
          12,
          width * 0.52,
          height * 0.5,
          Math.max(width, height) * 0.65
        );
        bgGrad.addColorStop(0, '#131C23');
        bgGrad.addColorStop(1, '#090D12');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        ctx.save();
        ctx.strokeStyle = 'rgba(232, 238, 246, 0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(width * 0.5, height * 0.54, width * 0.4, height * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `${skin.accentColor}26`;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.ellipse(width * 0.5, height * 0.54, width * 0.28, height * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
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

      // Generate gracefully slithering 3D serpent scaled cleanly to stage size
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
        isBoosting: false,
        color: skin.primaryColor,
        accentColor: skin.accentColor,
      };

      const vfxQuality = getSettings().vfxQuality || 'high';
      renderer.drawSnake(mockSnake, [], time, vfxQuality);
      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [skin, width, height, frameless]);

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
