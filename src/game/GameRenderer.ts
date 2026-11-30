import {
  AbilityZone,
  ArenaThemeId,
  CollectingOrb,
  DamagePopup,
  ExplosionEffect,
  FoodItem,
  MapObstacle,
  Particle,
  ShadowClone,
  ShieldPowerup,
  Snake,
  SnakeArchetype,
  TrailHazard,
} from '../types';
import { getSkinById } from '../utils/skins';
import { GAME_ART } from '../utils/uiAssets';
import { SnakeModelRenderer } from './SnakeModelRenderer';
import { ArenaRenderer } from './arena/ArenaRenderer';
import { ArenaWorldData } from './arena/ArenaEnvironment';
import {
  drawAbilityZones as renderAbilityZones,
  drawShadowClones as renderShadowClones,
  drawSnakeSkillEffects,
} from './abilities/abilityRenderer';
import type { VfxQuality } from '../utils/settings';
import { SnakeAuraRenderer } from './vfx/SnakeAuraRenderer';
import type { PixelVfxManager, VfxLayer } from './vfx/PixelVfxManager';

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private viewport = { minX: 0, maxX: 6000, minY: 0, maxY: 6000 };

  // Pre-baked 3D top-down armored snake model renderer + atmospheric arena & aura renderers
  private snakeModelRenderer = new SnakeModelRenderer();
  private arenaRenderer = new ArenaRenderer();
  private auraRenderer = new SnakeAuraRenderer();

  private batteryImage: HTMLImageElement | null = null;
  private bossHeadImage: HTMLImageElement | null = null;
  private bountyTargetImage: HTMLImageElement | null = null;

  private cachedBatteryCanvas: HTMLCanvasElement | null = null;
  private cachedBossCanvas: HTMLCanvasElement | null = null;
  private cachedBountyCanvas: HTMLCanvasElement | null = null;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;

    if (typeof window !== 'undefined') {
      this.batteryImage = new Image();
      this.batteryImage.src = GAME_ART.energyBattery;

      this.bossHeadImage = new Image();
      this.bossHeadImage.src = GAME_ART.bossHydra;

      this.bountyTargetImage = new Image();
      this.bountyTargetImage.src = GAME_ART.bountyHvt;
    }
  }

  private getCachedSprite(
    img: HTMLImageElement | null,
    cachedType: 'battery' | 'boss' | 'bounty',
    size: number,
    isCircle = false
  ): HTMLCanvasElement | null {
    if (!img || !img.complete || img.naturalWidth === 0) return null;
    if (cachedType === 'battery' && this.cachedBatteryCanvas) return this.cachedBatteryCanvas;
    if (cachedType === 'boss' && this.cachedBossCanvas) return this.cachedBossCanvas;
    if (cachedType === 'bounty' && this.cachedBountyCanvas) return this.cachedBountyCanvas;

    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = size;
      offscreen.height = size;
      const offCtx = offscreen.getContext('2d');
      if (!offCtx) return null;

      if (isCircle) {
        offCtx.beginPath();
        offCtx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        offCtx.clip();
      } else {
        offCtx.beginPath();
        offCtx.roundRect(0, 0, size, size, Math.max(4, size * 0.16));
        offCtx.clip();
      }
      offCtx.drawImage(img, 0, 0, size, size);

      if (cachedType === 'battery') this.cachedBatteryCanvas = offscreen;
      else if (cachedType === 'boss') this.cachedBossCanvas = offscreen;
      else if (cachedType === 'bounty') this.cachedBountyCanvas = offscreen;

      return offscreen;
    } catch {
      return null;
    }
  }

  public setViewport(cameraX: number, cameraY: number, viewWidth: number, viewHeight: number) {
    const margin = 180;
    const halfW = viewWidth / 2 + margin;
    const halfH = viewHeight / 2 + margin;
    this.viewport.minX = cameraX - halfW;
    this.viewport.maxX = cameraX + halfW;
    this.viewport.minY = cameraY - halfH;
    this.viewport.maxY = cameraY + halfH;
  }

  public clear(width: number, height: number) {
    this.ctx.fillStyle = '#05080A';
    this.ctx.fillRect(0, 0, width, height);
  }

  // Draw fire, ice, and toxic hazard trails left behind by Phoenix, Frost, and Venom
  public drawTrailHazards(hazards: TrailHazard[]) {
    if (!hazards || hazards.length === 0) return;
    const ctx = this.ctx;
    const { minX, maxX, minY, maxY } = this.viewport;

    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (h.x < minX - 50 || h.x > maxX + 50 || h.y < minY - 50 || h.y > maxY + 50) {
        continue;
      }

      const lifeRatio = Math.max(0, h.duration / h.maxDuration);
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, lifeRatio * 1.1);
      ctx.translate(h.x, h.y);

      if (h.type === 'fire') {
        const flicker = 1 + Math.sin(Date.now() * 0.015 + h.id) * 0.15;
        const r = h.radius * flicker;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, '#f97316');
        grad.addColorStop(0.7, 'rgba(239, 68, 68, 0.6)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.type === 'ice') {
        const r = h.radius;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        grad.addColorStop(0, '#e0f2fe');
        grad.addColorStop(0.4, '#38bdf8');
        grad.addColorStop(0.8, 'rgba(14, 165, 233, 0.4)');
        grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          ctx.lineTo(Math.cos(a) * (r * 0.65), Math.sin(a) * (r * 0.65));
        }
        ctx.closePath();
        ctx.stroke();
      } else if (h.type === 'toxic') {
        const r = h.radius;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        grad.addColorStop(0, '#d9f99d');
        grad.addColorStop(0.4, '#84cc16');
        grad.addColorStop(0.8, 'rgba(101, 163, 13, 0.45)');
        grad.addColorStop(1, 'rgba(101, 163, 13, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  // Draw atmospheric themed arena world (Zero gridlines!)
  public drawArenaEnvironment(
    world: ArenaWorldData,
    cameraX: number,
    cameraY: number,
    viewWidth: number,
    viewHeight: number,
    timeSec: number
  ) {
    this.arenaRenderer.drawEnvironment(
      this.ctx,
      world,
      this.viewport,
      cameraX,
      cameraY,
      viewWidth,
      viewHeight,
      timeSec
    );
  }

  public drawObstacles(obstacles: MapObstacle[], themeId: ArenaThemeId, timeSec: number) {
    this.arenaRenderer.drawObstacles(this.ctx, obstacles, themeId, this.viewport, timeSec);
  }

  public drawAbilityZones(zones: AbilityZone[], timeSec: number) {
    renderAbilityZones(this.ctx, zones, this.viewport, timeSec);
  }

  public drawShadowClones(clones: ShadowClone[], timeSec: number) {
    renderShadowClones(this.ctx, clones, this.viewport, timeSec);
  }

  public drawPixelVfxLayer(pixelVfx: PixelVfxManager, layer: VfxLayer) {
    pixelVfx.drawLayer(this.ctx, layer, this.viewport);
  }

  // Smooth magnetic collection light streaks arcing into snake mouth
  public drawCollectingOrbs(orbs: CollectingOrb[]) {
    if (!orbs || orbs.length === 0) return;
    const ctx = this.ctx;
    ctx.save();
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const t = Math.max(0, Math.min(1, o.elapsed / o.duration));
      const r = Math.max(1.8, o.radius * (1 - t * 0.55));
      ctx.globalAlpha = 1 - t * 0.6;
      ctx.fillStyle = o.isCashCoin ? '#E8A32A' : o.color;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = o.isCashCoin ? '#FEF08A' : '#FFFFFF';
      ctx.globalAlpha = (1 - t) * 0.45;
      ctx.lineWidth = Math.max(1, r * 0.6);
      ctx.beginPath();
      ctx.moveTo(o.startX + (o.x - o.startX) * 0.4, o.startY + (o.y - o.startY) * 0.4);
      ctx.lineTo(o.x, o.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw glowing arena energy orbs & cash coins (Hover, soft pulse, crystalline specular glint)
  public drawFood(foods: FoodItem[]) {
    const ctx = this.ctx;
    const { minX, maxX, minY, maxY } = this.viewport;

    for (let idx = 0; idx < foods.length; idx++) {
      const food = foods[idx];
      if (food.x < minX || food.x > maxX || food.y < minY || food.y > maxY) {
        continue;
      }

      const hoverY = food.y + Math.sin(food.pulsePhase * 0.9) * (food.isSpecial ? 2.4 : 1.4);

      if (food.isCashCoin) {
        const pulse = 1 + Math.sin(food.pulsePhase) * 0.14;
        const r = food.radius * pulse;
        const spinX = Math.max(0.45, Math.abs(Math.cos(food.pulsePhase * 0.55)));

        ctx.save();
        ctx.translate(food.x, hoverY);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, r + 4, r * 0.75 * spinX, r * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle warm halo
        ctx.fillStyle = 'rgba(232, 163, 42, 0.20)';
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.scale(spinX, 1);
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#E8A32A';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(-r * 0.28, -r * 0.28, r * 0.32, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1E1404';
        ctx.font = '600 ' + Math.max(9, Math.floor(r * 1.1)) + 'px Space Grotesk, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 0.5);
        ctx.restore();
        continue;
      }

      let durationAlpha = 1.0;
      let durationScale = 1.0;
      if (food.duration !== undefined && food.duration < 0.9) {
        durationAlpha = Math.max(0.2, food.duration / 0.9);
        if (Math.sin(food.duration * 25) < 0) durationAlpha *= 0.4;
        durationScale = 0.55 + 0.45 * (food.duration / 0.9);
      }

      const pulse = 1 + Math.sin(food.pulsePhase) * 0.12;
      const r = food.radius * pulse * durationScale;

      // Soft atmospheric ground glow
      ctx.fillStyle = food.color;
      ctx.globalAlpha = (food.isSpecial ? 0.30 : 0.18) * durationAlpha;
      ctx.beginPath();
      ctx.arc(food.x, hoverY, r + (food.isSpecial ? 4 : 2.5), 0, Math.PI * 2);
      ctx.fill();

      // Main orb sphere
      ctx.globalAlpha = 0.96 * durationAlpha;
      ctx.beginPath();
      ctx.arc(food.x, hoverY, r, 0, Math.PI * 2);
      ctx.fill();

      // Crisp inner diamond highlight for high-value special drops
      if (food.isSpecial) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = 0.85 * durationAlpha;
        ctx.beginPath();
        ctx.arc(food.x, hoverY, r * 0.88, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Specular gleam
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.85 * durationAlpha;
      ctx.beginPath();
      ctx.arc(food.x - r * 0.3, hoverY - r * 0.3, r * 0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1.0;
    }
  }

  // Draw Arena Shield Orbs (non-weapon defensive energy pickups)
  public drawShields(shields: ShieldPowerup[]) {
    const ctx = this.ctx;
    const { minX, maxX, minY, maxY } = this.viewport;

    for (const s of shields) {
      if (s.x < minX - 60 || s.x > maxX + 60 || s.y < minY - 60 || s.y > maxY + 60) {
        continue;
      }
      ctx.save();
      const hoverY = s.y + Math.sin(s.pulsePhase) * 4.5;
      ctx.translate(s.x, hoverY);

      ctx.save();
      ctx.rotate(s.pulsePhase * 0.7);
      ctx.strokeStyle = '#4DA6E8';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(77, 166, 232, 0.18)';
      ctx.strokeStyle = '#4DA6E8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const cachedBattery = this.getCachedSprite(this.batteryImage, 'battery', 38, true);
      if (cachedBattery) {
        ctx.drawImage(cachedBattery, -s.radius * 0.72, -s.radius * 0.72, s.radius * 1.44, s.radius * 1.44);
      } else {
        ctx.fillStyle = '#4DA6E8';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(8, -5);
        ctx.lineTo(8, 3);
        ctx.lineTo(0, 9);
        ctx.lineTo(-8, 3);
        ctx.lineTo(-8, -5);
        ctx.closePath();
        ctx.fill();
      }

      ctx.font = '600 10px Space Grotesk, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#BAE6FD';
      ctx.fillText('Shield', 0, -s.radius - 9);
      ctx.restore();
    }
  }

  // Draw explosion shockwaves & blast rings (with custom death effect styles & 144Hz Viewport Culling)
  public drawExplosions(explosions: ExplosionEffect[]) {
    const ctx = this.ctx;
    const { minX, maxX, minY, maxY } = this.viewport;

    for (const exp of explosions) {
      const progress = exp.elapsed / exp.duration;
      const currentRadius = exp.radius + (exp.maxRadius - exp.radius) * progress;

      // Viewport Frustum Culling
      if (
        exp.x < minX - currentRadius ||
        exp.x > maxX + currentRadius ||
        exp.y < minY - currentRadius ||
        exp.y > maxY + currentRadius
      ) {
        continue;
      }

      const alpha = Math.max(0, 1 - progress);

      ctx.save();
      ctx.translate(exp.x, exp.y);

      if (exp.style === 'retro-pixel-puff') {
        // 8-Bit Arcade Kaboom: Expanding stepped chunky pixel fire clouds
        ctx.globalAlpha = alpha;
        const puffCount = 8;
        for (let i = 0; i < puffCount; i++) {
          const ang = (i * Math.PI * 2) / puffCount + progress;
          const dist = currentRadius * 0.55 * progress;
          const px = Math.cos(ang) * dist;
          const py = Math.sin(ang) * dist;
          const puffSize = Math.max(6, (currentRadius * 0.45) * (1 - progress * 0.5));
          
          // Stepped pixel fire square cluster
          ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
          ctx.fillRect(px - puffSize / 2, py - puffSize / 2, puffSize, puffSize);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(px - puffSize * 0.3, py - puffSize * 0.3, puffSize * 0.6, puffSize * 0.6);
        }
        // Stepped shockwave square ring
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = Math.max(2, 6 * (1 - progress));
        ctx.strokeRect(-currentRadius * 0.6, -currentRadius * 0.6, currentRadius * 1.2, currentRadius * 1.2);

        ctx.restore();
        continue;
      }

      if (exp.style === 'retro-crt-glitch') {
        // CRT Fatal Glitch: Horizontal tear scanlines & chromatic aberration
        ctx.globalAlpha = alpha;
        const lineCount = 7;
        for (let i = -lineCount; i <= lineCount; i++) {
          const yOff = (i / lineCount) * currentRadius * 0.8;
          const barW = currentRadius * (1.2 + Math.sin(i * 3 + progress * 10) * 0.3);
          const xShift = Math.sin(i * 5 + progress * 15) * 14;

          // Green / Cyan phosphor bar
          ctx.fillStyle = 'rgba(34, 197, 94, 0.4)';
          ctx.fillRect(xShift - barW / 2, yOff - 2, barW, 4);

          // Chromatic magenta offset
          ctx.fillStyle = 'rgba(236, 72, 153, 0.35)';
          ctx.fillRect(xShift - barW / 2 + 5, yOff - 1, barW, 3);
        }
        // Phosphor frame box
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 3 * (1 - progress);
        ctx.strokeRect(-currentRadius * 0.7, -currentRadius * 0.5, currentRadius * 1.4, currentRadius);

        ctx.restore();
        continue;
      }

      if (exp.style === 'retro-comic-pow') {
        // Comic POP Starburst
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 3;

        const points = 12;
        ctx.beginPath();
        for (let i = 0; i < points * 2; i++) {
          const r = i % 2 === 0 ? currentRadius * 0.8 : currentRadius * 0.45;
          const a = (i * Math.PI) / points;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Halftone dots
        ctx.fillStyle = '#f43f5e';
        for (let d = 0; d < 8; d++) {
          const da = (d * Math.PI * 2) / 8;
          const dr = currentRadius * 0.6;
          ctx.beginPath();
          ctx.arc(Math.cos(da) * dr, Math.sin(da) * dr, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        continue;
      }

      if (exp.style === 'retro-arcade-ghost') {
        // 8-Bit Ghost Ethereal Halo
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4 * (1 - progress);
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.ellipse(0, -currentRadius * 0.2, currentRadius * 0.6, currentRadius * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(0, 0, currentRadius * 0.75, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (exp.style === 'retro-coin-shower') {
        // Arcade Jackpot 777: Sparkling radial payout shockwave
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 5 * (1 - progress);
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(0, 0, currentRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Radiating 8-bit star lines
        for (let s = 0; s < 8; s++) {
          const sang = (s * Math.PI * 2) / 8 + progress;
          ctx.beginPath();
          ctx.moveTo(Math.cos(sang) * currentRadius * 0.3, Math.sin(sang) * currentRadius * 0.3);
          ctx.lineTo(Math.cos(sang) * currentRadius * 0.9, Math.sin(sang) * currentRadius * 0.9);
          ctx.stroke();
        }

        ctx.restore();
        continue;
      }

      if (exp.style === 'retro-pixel-skull' || exp.style === 'skull') {
        // 16-Bit Demon Skull Hologram / Explosion
        ctx.strokeStyle = exp.color;
        ctx.lineWidth = 4 * (1 - progress);
        ctx.globalAlpha = alpha;
        ctx.shadowColor = exp.color;
        ctx.shadowBlur = 30;

        // Expanding skull cranium
        ctx.beginPath();
        ctx.arc(0, -currentRadius * 0.15, currentRadius * 0.45, 0, Math.PI * 2);
        ctx.stroke();

        // Jaw
        ctx.strokeRect(-currentRadius * 0.22, currentRadius * 0.2, currentRadius * 0.44, currentRadius * 0.25);

        // Eye sockets
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(-currentRadius * 0.16, -currentRadius * 0.1, currentRadius * 0.1, 0, Math.PI * 2);
        ctx.arc(currentRadius * 0.16, -currentRadius * 0.1, currentRadius * 0.1, 0, Math.PI * 2);
        ctx.fill();

        // Shockwave ring
        ctx.strokeStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, currentRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (exp.style === 'retro-synth-vector') {
        // 80s Neon Vector Wireframe polygon
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 3 * (1 - progress);
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 20;

        // Rotating hexagon wireframe
        ctx.rotate(progress * 2);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6;
          const x = Math.cos(a) * currentRadius * 0.7;
          const y = Math.sin(a) * currentRadius * 0.7;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();

        // Inner magenta diamond
        ctx.strokeStyle = '#f43f5e';
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI * 2) / 4 - progress * 3;
          const x = Math.cos(a) * currentRadius * 0.4;
          const y = Math.sin(a) * currentRadius * 0.4;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (exp.style === 'retro-voxel-shatter') {
        // 3D Voxel Grid Shatter shockwave
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 3 * (1 - progress);
        ctx.strokeRect(-currentRadius * 0.65, -currentRadius * 0.65, currentRadius * 1.3, currentRadius * 1.3);

        ctx.strokeStyle = '#60a5fa';
        ctx.strokeRect(-currentRadius * 0.35, -currentRadius * 0.35, currentRadius * 0.7, currentRadius * 0.7);

        ctx.restore();
        continue;
      }

      if (exp.style === 'retro-slime-splat') {
        // Toxic Slime puddle splatter
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(132, 204, 22, 0.3)';
        ctx.beginPath();
        ctx.arc(0, 0, currentRadius * 0.65, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#84cc16';
        ctx.lineWidth = 4 * (1 - progress);
        ctx.beginPath();
        ctx.arc(0, 0, currentRadius * 0.85, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (exp.style === 'retro-black-hole' || exp.style === 'void') {
        // 16-Bit Gravitational Rift Singularity
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 5 * (1 - progress);
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.arc(0, 0, currentRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Event Horizon (Deep Black Void Core)
        ctx.fillStyle = '#05030a';
        ctx.beginPath();
        ctx.arc(0, 0, currentRadius * 0.5, 0, Math.PI * 2);
        ctx.fill();

        // Glowing purple vortex rings
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2;
        ctx.rotate(progress * Math.PI * 4);
        ctx.beginPath();
        ctx.arc(0, 0, currentRadius * 0.35, 0, Math.PI * 1.5);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      // Standard / Supernova Shockwave fallback
      ctx.strokeStyle = exp.color;
      ctx.lineWidth = (exp.style === 'supernova' ? 10 : 6) * (1 - progress);
      ctx.globalAlpha = alpha;
      ctx.shadowColor = exp.color;
      ctx.shadowBlur = 25;
      ctx.beginPath();
      ctx.arc(0, 0, currentRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner explosive flash core
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, currentRadius * 0.75);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      gradient.addColorStop(0.3, exp.color);
      gradient.addColorStop(0.7, 'rgba(239, 68, 68, 0.3)');
      gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, currentRadius * 0.75, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // Draw floating particles with rich shapes (retro-coin, retro-ghost, retro-voxel, retro-slime, retro-vector, retro-comic, etc.)
  public drawParticles(particles: Particle[]) {
    const ctx = this.ctx;
    const { minX, maxX, minY, maxY } = this.viewport;

    for (const p of particles) {
      // Frustum culling: skip offscreen particles
      if (p.x < minX - 40 || p.x > maxX + 40 || p.y < minY - 40 || p.y > maxY + 40) {
        continue;
      }

      const alpha = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);
      if (p.rotation !== undefined) {
        ctx.rotate(p.rotation);
      }

      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;

      if (p.shape === 'retro-coin') {
        // 8-Bit Golden Pixel Coin
        const s = p.size;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Inner coin rim & shine
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-s * 0.25, -s * 0.25, s * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'retro-ghost') {
        // 8-Bit Arcade Ghost (Pac-Man style soul)
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        // Rounded head
        ctx.arc(0, -s * 0.2, s * 0.7, Math.PI, 0);
        // Body sides down to wavy skirt
        ctx.lineTo(s * 0.7, s * 0.6);
        ctx.lineTo(s * 0.35, s * 0.35);
        ctx.lineTo(0, s * 0.6);
        ctx.lineTo(-s * 0.35, s * 0.35);
        ctx.lineTo(-s * 0.7, s * 0.6);
        ctx.closePath();
        ctx.fill();

        // Big white pixel eyes
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-s * 0.5, -s * 0.35, s * 0.35, s * 0.45);
        ctx.fillRect(s * 0.15, -s * 0.35, s * 0.35, s * 0.45);
        // Blue pupils looking up
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-s * 0.45, -s * 0.3, s * 0.2, s * 0.25);
        ctx.fillRect(s * 0.2, -s * 0.3, s * 0.2, s * 0.25);
      } else if (p.shape === 'retro-voxel') {
        // 3D Isometric Voxel Cube
        const s = p.size;
        // Top Face (lightest)
        ctx.fillStyle = '#93c5fd';
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.86, -s * 0.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(-s * 0.86, -s * 0.5);
        ctx.closePath();
        ctx.fill();

        // Left Face (medium)
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-s * 0.86, -s * 0.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.86, s * 0.5);
        ctx.closePath();
        ctx.fill();

        // Right Face (shadow)
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(s * 0.86, -s * 0.5);
        ctx.lineTo(s * 0.86, s * 0.5);
        ctx.lineTo(0, s);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'retro-comic') {
        // Comic POW! Badge
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.5;
        const s = p.size;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const r = i % 2 === 0 ? s : s * 0.65;
          const a = (i * Math.PI) / 8;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.font = '900 9px Impact, Space Grotesk, sans-serif';
        ctx.fillStyle = '#dc2626';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.text || 'POW!', 0, 0);
      } else if (p.shape === 'retro-glitch-bar') {
        // CRT Glitch Tear Bar
        const w = p.size * 3;
        const h = p.size * 0.8;
        ctx.fillStyle = p.color;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        // Chromatic edge offset
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(-w / 2 + 3, -h / 2 + 1, w * 0.6, h * 0.6);
      } else if (p.shape === 'retro-vector') {
        // Glowing Neon Vector Wireframe
        const s = p.size;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s, 0);
        ctx.closePath();
        ctx.stroke();
      } else if (p.shape === 'retro-slime') {
        // Juicy Toxic Slime Drop
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-s * 0.3, -s * 0.3, s * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'retro-skull' || p.shape === 'skull') {
        // 16-Bit Pixel Skull
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, -s * 0.15, s * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-s * 0.4, s * 0.15, s * 0.8, s * 0.45);
        // Eye sockets
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-s * 0.35, -s * 0.25, s * 0.25, s * 0.3);
        ctx.fillRect(s * 0.1, -s * 0.25, s * 0.25, s * 0.3);
      } else if (p.shape === 'retro-flame-pixel') {
        // Chunky 8-bit Fire Pixel
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-s * 0.2, -s * 0.2, s * 0.4, s * 0.4);
      } else if (p.shape === 'dollar') {
        // Gold Cash Symbol
        ctx.font = `bold ${Math.max(12, Math.floor(p.size * 2.2))}px Space Grotesk, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 0);
      } else if (p.shape === 'binary') {
        // Matrix Falling Binary
        ctx.font = `bold ${Math.max(10, Math.floor(p.size * 2))}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.text || '1', 0, 0);
      } else if (p.shape === 'star') {
        // 4-Point Radiant Sparkle
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.25, -s * 0.25);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.25, s * 0.25);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.25, s * 0.25);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.25, -s * 0.25);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'lightning') {
        // Jagged electrical spark
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-p.size, -p.size);
        ctx.lineTo(0, 0);
        ctx.lineTo(-p.size * 0.5, p.size * 0.5);
        ctx.lineTo(p.size, p.size);
        ctx.stroke();
      } else if (p.shape === 'square') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else if (p.shape === 'bat') {
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.2);
        ctx.quadraticCurveTo(s * 0.5, -s * 0.8, s, -s * 0.3);
        ctx.quadraticCurveTo(s * 0.6, 0.2 * s, 0, s * 0.5);
        ctx.quadraticCurveTo(-s * 0.6, 0.2 * s, -s, -s * 0.3);
        ctx.quadraticCurveTo(-s * 0.5, -s * 0.8, 0, s * 0.2);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'snowflake') {
        const s = p.size;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        for (let a = 0; a < 3; a++) {
          ctx.beginPath();
          const ang = (a * Math.PI) / 3;
          ctx.moveTo(-Math.cos(ang) * s, -Math.sin(ang) * s);
          ctx.lineTo(Math.cos(ang) * s, Math.sin(ang) * s);
          ctx.stroke();
        }
      } else if (p.shape === 'gear') {
        const s = p.size;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rInner = s * 0.65;
          const rOuter = s;
          ctx.lineTo(Math.cos(ang - 0.15) * rOuter, Math.sin(ang - 0.15) * rOuter);
          ctx.lineTo(Math.cos(ang + 0.15) * rOuter, Math.sin(ang + 0.15) * rOuter);
          ctx.lineTo(Math.cos(ang + 0.25) * rInner, Math.sin(ang + 0.25) * rInner);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'acid') {
        const s = p.size;
        ctx.beginPath();
        ctx.arc(0, 0, s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-s * 0.3, -s * 0.3, s * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'feather') {
        const s = p.size;
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 1.6, s * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'bubble') {
        const s = p.size;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.beginPath();
        ctx.arc(0, 0, s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-s * 0.35, -s * 0.35, s * 0.28, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Draw Damage & Cash Popups (with Frustum Culling)
  public drawDamagePopups(popups: DamagePopup[]) {
    const ctx = this.ctx;
    const { minX, maxX, minY, maxY } = this.viewport;

    for (const dp of popups) {
      if (dp.x < minX - 80 || dp.x > maxX + 80 || dp.y < minY - 80 || dp.y > maxY + 80) {
        continue;
      }

      const alpha = dp.life / dp.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      const isCash = dp.text.includes('CASH') || dp.text.includes('$');
      ctx.font = isCash ? 'bold 18px Space Grotesk, sans-serif' : 'bold 16px Space Grotesk, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = dp.color;
      ctx.shadowColor = isCash ? '#eab308' : '#000000';
      ctx.shadowBlur = isCash ? 12 : 5;
      ctx.fillText(dp.text, dp.x, dp.y);
      ctx.restore();
    }
  }

  public drawSnake(
    snake: Snake,
    allSnakes: Snake[] = [],
    timeSec = Date.now() / 1000,
    vfxQuality: VfxQuality = 'high',
    cameraX?: number,
    cameraY?: number
  ) {
    if (snake.isDead || snake.segments.length === 0) return;

    const head = snake.segments[0];
    const { minX, maxX, minY, maxY } = this.viewport;
    if (!snake.isPlayer) {
      if (snake.minX !== undefined && snake.maxX !== undefined && snake.minY !== undefined && snake.maxY !== undefined) {
        if (snake.maxX < minX - 100 || snake.minX > maxX + 100 || snake.maxY < minY - 100 || snake.minY > maxY + 100) {
          return;
        }
      } else {
        const tail = snake.segments[snake.segments.length - 1];
        if (
          Math.max(head.x, tail.x) < minX - 120 ||
          Math.min(head.x, tail.x) > maxX + 120 ||
          Math.max(head.y, tail.y) < minY - 120 ||
          Math.min(head.y, tail.y) > maxY + 120
        ) {
          return;
        }
      }
    }

    const ctx = this.ctx;
    const skin = getSkinById(snake.skinId);
    const archetype = skin.archetype || snake.archetype || 'cyber';
    const isPhasing = !!(snake.isPhasing || (archetype === 'phantom' && (snake.abilityActiveTimer || 0) > 0));
    const isCloaked = !!(snake.cloakTimer && snake.cloakTimer > 0);

    // Distance-based aura density/intensity attenuation (1.0 near camera -> 0.25 at screen edges)
    let distFactor = 1.0;
    if (cameraX !== undefined && cameraY !== undefined && !snake.isPlayer) {
      const camDist = Math.hypot(head.x - cameraX, head.y - cameraY);
      if (camDist > 420) {
        distFactor = Math.max(0.25, 1 - (camDist - 420) / 950);
      }
    }

    // Compute smooth alpha (spawn materialization, Phantom Phase Shift exit warning flicker, Ninja cloak)
    let bodyAlpha = 1.0;
    if (snake.spawnAnimTimer && snake.spawnAnimTimer > 0) {
      bodyAlpha *= 1 - snake.spawnAnimTimer / 0.4;
    }
    if (isPhasing) {
      const rem = snake.abilityActiveTimer || 0;
      bodyAlpha *= rem < 0.6 ? (Math.sin(timeSec * 36) > 0 ? 0.65 : 0.25) : 0.36;
    } else if (isCloaked) {
      bodyAlpha *= snake.isPlayer ? 0.42 : 0.16;
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0.08, bodyAlpha);

    const baseRadius = snake.isBoss
      ? 25 + Math.min(snake.length * 0.14, 16)
      : 13 + Math.min(snake.length * 0.12, 10);
    const totalSegs = snake.segments.length;
    if (totalSegs < 2) {
      ctx.restore();
      return;
    }

    const segRadii: number[] = new Array(totalSegs);
    for (let i = 0; i < totalSegs; i++) {
      if (i === 0) segRadii[i] = baseRadius * 1.05;
      else if (i <= 3) segRadii[i] = baseRadius * (0.96 + (i / 3) * 0.12);
      else {
        const t = (i - 3) / Math.max(1, totalSegs - 4);
        segRadii[i] = Math.max(2.8, baseRadius * 1.08 * (0.16 + 0.84 * Math.pow(1 - t, 0.88)));
      }
    }

    const leftPoints: Array<{ x: number; y: number }> = new Array(totalSegs);
    const rightPoints: Array<{ x: number; y: number }> = new Array(totalSegs);
    const segAngles: number[] = new Array(totalSegs);

    for (let i = 0; i < totalSegs; i++) {
      const cur = snake.segments[i];
      let dx = 0;
      let dy = 0;
      if (i === 0) {
        dx = cur.x - snake.segments[1].x;
        dy = cur.y - snake.segments[1].y;
      } else if (i === totalSegs - 1) {
        dx = snake.segments[i - 1].x - cur.x;
        dy = snake.segments[i - 1].y - cur.y;
      } else {
        dx = snake.segments[i - 1].x - snake.segments[i + 1].x;
        dy = snake.segments[i - 1].y - snake.segments[i + 1].y;
      }

      let len = Math.hypot(dx, dy);
      if (len < 0.001) {
        dx = Math.cos(cur.angle || 0);
        dy = Math.sin(cur.angle || 0);
        len = 1;
      }
      segAngles[i] = Math.atan2(dy, dx);
      const nx = -dy / len;
      const ny = dx / len;
      const r = segRadii[i];
      leftPoints[i] = { x: cur.x + nx * r, y: cur.y + ny * r };
      rightPoints[i] = { x: cur.x - nx * r, y: cur.y - ny * r };
    }

    const splineIndices: number[] = [];
    const splineStep = totalSegs > 80 ? 3 : totalSegs > 35 ? 2 : 1;
    for (let i = 0; i < totalSegs; i++) {
      if (i <= 3 || i >= totalSegs - 2 || i % splineStep === 0) splineIndices.push(i);
    }

    const tailSeg = snake.segments[totalSegs - 1];
    const prevTailSeg = snake.segments[Math.max(0, totalSegs - 2)];
    const tailExhaustAngle = Math.atan2(tailSeg.y - prevTailSeg.y, tailSeg.x - prevTailSeg.x);
    const tailR = segRadii[totalSegs - 1];
    const tailTipX = tailSeg.x + Math.cos(tailExhaustAngle) * (tailR * 1.6);
    const tailTipY = tailSeg.y + Math.sin(tailExhaustAngle) * (tailR * 1.6);

    const resolvedArch = ((archetype as string) === 'void' ? 'blackhole' : archetype) as SnakeArchetype;
    if (!snake.archetype) snake.archetype = resolvedArch;

    // 1a. Bespoke 16-Snake Behind-Body Elemental Aura (restrained during calm slither, reactive to boost/skill)
    this.auraRenderer.drawAuraBehind(ctx, snake, baseRadius, timeSec, vfxQuality, distFactor, 1.0);

    // 1b. Tail Boost Thruster
    if (snake.isBoosting) {
      ctx.save();
      ctx.translate(tailTipX, tailTipY);
      ctx.rotate(tailExhaustAngle);

      const flicker = Math.sin(timeSec * 44 + (snake.id.charCodeAt(0) || 0)) * 5;
      const flameLen = 28 + baseRadius * 1.3 + flicker;
      const flameW = Math.max(8, tailR * 2.4);

      const grad = ctx.createLinearGradient(0, 0, flameLen, 0);
      grad.addColorStop(0, '#f97316');
      grad.addColorStop(0.4, '#E8A32A');
      grad.addColorStop(0.8, skin.accentColor || '#38bdf8');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

      ctx.globalAlpha = 0.88 * bodyAlpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -flameW * 0.48);
      ctx.quadraticCurveTo(flameLen * 0.45, -flameW * 0.62, flameLen, 0);
      ctx.quadraticCurveTo(flameLen * 0.45, flameW * 0.62, 0, flameW * 0.48);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -flameW * 0.2);
      ctx.lineTo(flameLen * 0.52, 0);
      ctx.lineTo(0, flameW * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 2. Sculpted 3D Armored Snake Model
    this.snakeModelRenderer.drawSnakeModel(
      ctx,
      snake,
      skin,
      resolvedArch,
      baseRadius,
      segRadii,
      segAngles,
      leftPoints,
      rightPoints,
      splineIndices,
      tailTipX,
      tailTipY,
      tailExhaustAngle
    );

    const headR = baseRadius * 1.34;

    // Hit/damage reaction rim flash
    if (snake.hitFlashTimer && snake.hitFlashTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = Math.min(0.9, snake.hitFlashTimer / 0.18);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(head.x, head.y, headR + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Boss Head Crest Overlay
    if (snake.isBoss) {
      const cachedBoss = this.getCachedSprite(this.bossHeadImage, 'boss', 96, true);
      if (cachedBoss) {
        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(head.angle);
        const bossSize = headR * 2.3;
        ctx.drawImage(cachedBoss, -bossSize * 0.46, -bossSize * 0.5, bossSize, bossSize);
        ctx.strokeStyle = (snake.bossPhase || 1) >= 3 ? '#E04F54' : '#E8A32A';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, headR * 1.15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Arena Shield Orb Bubble
    if (snake.shieldHp && snake.shieldHp > 0) {
      ctx.save();
      ctx.translate(head.x, head.y);
      const r = headR * 1.48 + Math.sin(timeSec * 6) * 2.2;
      ctx.strokeStyle = '#4DA6E8';
      ctx.lineWidth = 2.2;
      ctx.fillStyle = 'rgba(77, 166, 232, 0.12)';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2b. Bespoke 16-Snake Above-Body Crisp Pixel Orbital Glints
    this.auraRenderer.drawAuraAbove(
      ctx,
      snake,
      baseRadius,
      timeSec,
      vfxQuality,
      distFactor,
      Math.max(0.08, bodyAlpha)
    );

    // 3. Bespoke 16-Snake Signature Skill Visual Effects
    drawSnakeSkillEffects(ctx, snake, allSnakes, headR, timeSec);

    ctx.restore();

    // Hide enemy overhead tag while Ninja is smoke-cloaked
    if (isCloaked && !snake.isPlayer) return;

    // 4. Clean Floating Name, Level & HP/Shield Plate
    ctx.save();
    ctx.translate(head.x, head.y - headR - 20);

    ctx.font = '600 12px Space Grotesk, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = snake.isPlayer ? '#EEF2F7' : '#CBD5E1';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 4;
    ctx.fillText(snake.name + ' · Lv.' + Math.max(1, Math.floor(snake.length / 10)), 0, -8);
    ctx.shadowBlur = 0;

    // HP Bar (shown when damaged or boss)
    if (snake.hp < snake.maxHp || snake.isBoss || (snake.shieldHp && snake.shieldHp > 0)) {
      const barWidth = snake.isBoss ? 64 : 46;
      const barHeight = 4.5;
      const hpRatio = Math.max(0, Math.min(1, snake.hp / snake.maxHp));

      ctx.fillStyle = 'rgba(10, 13, 18, 0.82)';
      ctx.fillRect(-barWidth / 2, 0, barWidth, barHeight);

      ctx.fillStyle = hpRatio < 0.35 ? '#E04F54' : hpRatio < 0.65 ? '#E8A32A' : '#38B778';
      ctx.fillRect(-barWidth / 2, 0, barWidth * hpRatio, barHeight);

      if (snake.shieldHp && snake.shieldHp > 0) {
        const shieldRatio = Math.max(0, Math.min(1, snake.shieldHp / (snake.maxShieldHp || 100)));
        ctx.fillStyle = '#4DA6E8';
        ctx.fillRect(-barWidth / 2, barHeight + 2, barWidth * shieldRatio, 3);
      }
    }

    // Active Taunt Callout Pill
    if (snake.activeEmote && snake.activeEmote.timer > 0) {
      const emote = snake.activeEmote;
      const progress = emote.timer / emote.maxTimer;
      const emoteAlpha = Math.min(1, Math.sin(progress * Math.PI) * 1.4);
      const floatY = -26 - Math.sin(timeSec * 6) * 2.5;

      ctx.save();
      ctx.globalAlpha = Math.max(0, emoteAlpha);
      ctx.translate(0, floatY);

      const emoteText = emote.text || 'Callout';
      ctx.font = '600 11px Space Grotesk, sans-serif';
      const badgeW = ctx.measureText(emoteText).width + 18;
      const badgeH = 22;

      ctx.fillStyle = 'rgba(17, 22, 30, 0.94)';
      ctx.strokeStyle = emote.color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-badgeW / 2, -badgeH / 2, badgeW, badgeH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#EEF2F7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emoteText, 0, 0);
      ctx.restore();
    }

    // Bounty Crown Pill
    if (snake.isBountyTarget) {
      ctx.save();
      const bountyCash = snake.bountyValue || 350;
      ctx.translate(0, -38 - Math.sin(timeSec * 5) * 2);
      const text = 'Most wanted · $' + bountyCash;
      ctx.font = '600 10px Space Grotesk, sans-serif';
      const bW = Math.max(ctx.measureText(text).width + 24, 114);
      ctx.fillStyle = 'rgba(17, 22, 30, 0.94)';
      ctx.strokeStyle = '#E8A32A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-bW / 2, -11, bW, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E8A32A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    // Boss Graviton Vortex & Body Power Cores
    if (snake.isBoss) {
      if (snake.bossVortexActive) {
        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(timeSec * 3.2);
        const vortexR = 115;
        ctx.fillStyle = 'rgba(10, 5, 25, 0.38)';
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, vortexR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (snake.bossCores) {
        for (const core of snake.bossCores) {
          if (!core.isDestroyed && snake.segments[core.segIndex]) {
            const seg = snake.segments[core.segIndex];
            ctx.save();
            ctx.translate(seg.x, seg.y);
            ctx.rotate(timeSec * 2.5 + core.id);
            ctx.fillStyle = '#E8A32A';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, -13);
            ctx.lineTo(11, 0);
            ctx.lineTo(0, 13);
            ctx.lineTo(-11, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }
  }
}
