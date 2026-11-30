/**
 * PixelFxAtlas — High-Performance Lazy Sprite-Strip Baker for patch-gg/pixelfx.
 *
 * Bakes any of the 14 curated MIT-licensed pixelfx effect modules with custom
 * per-snake color palettes into a compact offscreen horizontal sprite strip ONCE,
 * then blits individual crisp pixel frames at 120–144 FPS using GPU drawImage
 * with `imageSmoothingEnabled = false` (nearest-neighbor pixel scaling).
 *
 * Zero per-frame Uint32Array allocation, zero per-frame putImageData stalls,
 * authentic Bayer-dithered pixel art + additive pixel light buffer.
 */

// @ts-expect-error Vendored MIT ES modules from patch-gg/pixelfx
import { createFrame, clearFrame, createFx, composite } from './pixelfx/core/index.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxFeatherBurst from './pixelfx/fx/holy/feather-burst.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxSunburst from './pixelfx/fx/holy/sunburst.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxImplosion from './pixelfx/fx/explosions/implosion.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxPlasmaExplosion from './pixelfx/fx/explosions/plasma-explosion.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxFireworkBurst from './pixelfx/fx/explosions/firework-burst.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxFireBreath from './pixelfx/fx/fire/fire-breath.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxSnowflakeBurst from './pixelfx/fx/ice/snowflake-burst.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxZapHit from './pixelfx/fx/lightning/zap-hit.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxDarkExplosion from './pixelfx/fx/shadow/dark-explosion.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxPoof from './pixelfx/fx/spawn/poof.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxTimeStop from './pixelfx/fx/arcane/time-stop.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxManaBurst from './pixelfx/fx/arcane/mana-burst.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxCollectBurst from './pixelfx/fx/pickups/collect-burst.js';
// @ts-expect-error Vendored MIT pixelfx modules
import * as fxCritHit from './pixelfx/fx/impacts/crit-hit.js';

import type { PixelFxId } from './snakeVfxProfiles';

interface FxSpec {
  mod: any;
  /** True visual focal pivot in source pixel coordinates (centered on blast/orb/mouth) */
  pivotX: number;
  pivotY: number;
  /** Fraction [start, end] of meta.duration containing the punchiest top-down action */
  window: [number, number];
  /** Number of baked frames in the strip (10–14 frames preserves crisp hand-animated cadence) */
  frameCount: number;
  /** Base world-unit display size factor per source pixel (keeps pixel blocks crisp & uniform) */
  pixelScale: number;
  /** Option key name if accentPalette is provided */
  accentOptKey?: 'accent' | 'core' | 'stars';
}

const FX_REGISTRY: Record<PixelFxId, FxSpec> = {
  'feather-burst': {
    mod: fxFeatherBurst,
    pivotX: 80,
    pivotY: 60,
    window: [0.0, 0.72],
    frameCount: 14,
    pixelScale: 1.05,
  },
  sunburst: {
    mod: fxSunburst,
    pivotX: 64,
    pivotY: 64,
    window: [0.0, 0.5],
    frameCount: 12,
    pixelScale: 1.05,
  },
  implosion: {
    mod: fxImplosion,
    pivotX: 104,
    pivotY: 92,
    window: [0.22, 0.96],
    frameCount: 14,
    pixelScale: 0.92,
  },
  'plasma-explosion': {
    mod: fxPlasmaExplosion,
    pivotX: 112,
    pivotY: 100,
    window: [0.0, 0.78],
    frameCount: 14,
    pixelScale: 0.9,
    accentOptKey: 'accent',
  },
  'firework-burst': {
    mod: fxFireworkBurst,
    pivotX: 120,
    pivotY: 100,
    window: [0.12, 0.62],
    frameCount: 14,
    pixelScale: 0.85,
    accentOptKey: 'core',
  },
  'fire-breath': {
    mod: fxFireBreath,
    pivotX: 12,
    pivotY: 72,
    window: [0.0, 0.95],
    frameCount: 12,
    pixelScale: 1.15,
  },
  'snowflake-burst': {
    mod: fxSnowflakeBurst,
    pivotX: 70,
    pivotY: 58,
    window: [0.04, 0.68],
    frameCount: 14,
    pixelScale: 1.05,
  },
  'zap-hit': {
    mod: fxZapHit,
    pivotX: 76,
    pivotY: 56,
    window: [0.0, 0.9],
    frameCount: 12,
    pixelScale: 1.05,
  },
  'dark-explosion': {
    mod: fxDarkExplosion,
    pivotX: 140,
    pivotY: 152,
    window: [0.14, 0.58],
    frameCount: 14,
    pixelScale: 0.82,
  },
  poof: {
    mod: fxPoof,
    pivotX: 56,
    pivotY: 63,
    window: [0.0, 0.78],
    frameCount: 12,
    pixelScale: 1.12,
    accentOptKey: 'stars',
  },
  'time-stop': {
    mod: fxTimeStop,
    pivotX: 98,
    pivotY: 76,
    window: [0.06, 0.86],
    frameCount: 14,
    pixelScale: 0.96,
  },
  'mana-burst': {
    mod: fxManaBurst,
    pivotX: 104,
    pivotY: 96,
    window: [0.08, 0.86],
    frameCount: 14,
    pixelScale: 0.92,
  },
  'collect-burst': {
    mod: fxCollectBurst,
    pivotX: 56,
    pivotY: 64,
    window: [0.0, 0.72],
    frameCount: 10,
    pixelScale: 0.95,
  },
  'crit-hit': {
    mod: fxCritHit,
    pivotX: 84,
    pivotY: 80,
    window: [0.0, 0.82],
    frameCount: 10,
    pixelScale: 0.88,
  },
};

export interface BakedPixelStrip {
  canvas: HTMLCanvasElement;
  frameW: number;
  frameH: number;
  frameCount: number;
  pivotX: number;
  pivotY: number;
  pixelScale: number;
}

class PixelFxAtlasCache {
  private cache = new Map<string, BakedPixelStrip>();
  private readonly maxEntries = 48;

  public clear(): void {
    this.cache.clear();
  }

  public getCacheSize(): number {
    return this.cache.size;
  }

  /**
   * Retrieve (or lazily bake once) a horizontal sprite strip for the requested
   * pixelfx module & custom palette. Safe in headless/Node environments (returns null).
   */
  public getStrip(
    fxId: PixelFxId,
    palette: string[],
    accentPalette?: string[],
    glowColor?: string
  ): BakedPixelStrip | null {
    if (typeof document === 'undefined') return null;

    const spec = FX_REGISTRY[fxId];
    if (!spec) return null;

    const key = `${fxId}|${palette.join(',')}|${accentPalette ? accentPalette.join(',') : ''}|${glowColor || ''}`;
    const existing = this.cache.get(key);
    if (existing) {
      // Touch LRU ordering
      this.cache.delete(key);
      this.cache.set(key, existing);
      return existing;
    }

    const baked = this.bakeStrip(fxId, spec, palette, accentPalette, glowColor);
    if (!baked) return null;

    if (this.cache.size >= this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest) this.cache.delete(oldest);
    }
    this.cache.set(key, baked);
    return baked;
  }

  private bakeStrip(
    _fxId: PixelFxId,
    spec: FxSpec,
    palette: string[],
    accentPalette?: string[],
    glowColor?: string
  ): BakedPixelStrip | null {
    try {
      const meta = spec.mod.meta || {};
      const [srcW, srcH] = meta.size || [128, 128];
      const [origX, origY] = meta.origin || [srcW / 2, srcH / 2];
      const duration = meta.duration || 1.5;

      // Downsample oversized 280px frames by 1x (keep exact native crisp pixels; max 280x248)
      const frameW = srcW;
      const frameH = srcH;
      const count = spec.frameCount;

      const stripCanvas = document.createElement('canvas');
      stripCanvas.width = frameW * count;
      stripCanvas.height = frameH;
      const stripCtx = stripCanvas.getContext('2d');
      if (!stripCtx) return null;

      const tmpCanvas = document.createElement('canvas');
      tmpCanvas.width = frameW;
      tmpCanvas.height = frameH;
      const tmpCtx = tmpCanvas.getContext('2d');
      if (!tmpCtx) return null;

      const opts: Record<string, any> = {
        x: origX,
        y: origY,
        palette,
        light: 1.0,
      };
      if (accentPalette && spec.accentOptKey) {
        opts[spec.accentOptKey] = accentPalette;
      }
      if (glowColor) {
        opts.glow = glowColor;
      }

      const fx = createFx(spec.mod, opts);
      const frame = createFrame(frameW, frameH, 0, 0);
      const imgData = tmpCtx.createImageData(frameW, frameH);

      const startT = spec.window[0] * duration;
      const endT = spec.window[1] * duration;
      const stepT = count > 1 ? (endT - startT) / (count - 1) : 0;

      // Advance simulation cleanly to startT
      if (startT > 0.0001) {
        const preSteps = Math.max(1, Math.ceil(startT * 60));
        const preDt = startT / preSteps;
        for (let s = 0; s < preSteps; s++) fx.update(preDt);
      }

      for (let i = 0; i < count; i++) {
        clearFrame(frame);
        fx.draw(frame);
        composite(frame, imgData.data, null, 1.0);
        tmpCtx.putImageData(imgData, 0, 0);
        stripCtx.drawImage(tmpCanvas, i * frameW, 0);

        if (i < count - 1 && stepT > 0) {
          const subSteps = Math.max(1, Math.ceil(stepT * 60));
          const subDt = stepT / subSteps;
          for (let s = 0; s < subSteps; s++) fx.update(subDt);
        }
      }

      return {
        canvas: stripCanvas,
        frameW,
        frameH,
        frameCount: count,
        pivotX: spec.pivotX,
        pivotY: spec.pivotY,
        pixelScale: spec.pixelScale,
      };
    } catch {
      return null;
    }
  }

  /**
   * Blit a single frame of a baked pixel-art strip onto the main world canvas
   * with strict nearest-neighbor scaling (`imageSmoothingEnabled = false`) so
   * pixel art edges remain razor-sharp without affecting the smooth 3D snakes.
   */
  public drawFrame(
    ctx: CanvasRenderingContext2D,
    strip: BakedPixelStrip,
    progress01: number,
    worldX: number,
    worldY: number,
    scale = 1,
    angle = 0,
    alpha = 1,
    flipX = false
  ): void {
    const t = progress01 < 0 ? 0 : progress01 > 0.9999 ? 0.9999 : progress01;
    const frameIdx = Math.floor(t * strip.frameCount);
    const sx = frameIdx * strip.frameW;
    const s = strip.pixelScale * scale;
    const dw = Math.round(strip.frameW * s);
    const dh = Math.round(strip.frameH * s);
    const dx = -Math.round(strip.pivotX * s);
    const dy = -Math.round(strip.pivotY * s);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(worldX, worldY);
    if (angle !== 0) ctx.rotate(angle);
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(strip.canvas, sx, 0, strip.frameW, strip.frameH, dx, dy, dw, dh);
    ctx.restore();
  }
}

export const pixelFxAtlas = new PixelFxAtlasCache();

/** Verify any effect id exists and can instantiate cleanly in Node/headless tests. */
export function testInstantiatePixelFx(fxId: PixelFxId, palette: string[]): boolean {
  const spec = FX_REGISTRY[fxId];
  if (!spec) return false;
  const meta = spec.mod.meta || {};
  const [srcW, srcH] = meta.size || [96, 96];
  const [origX, origY] = meta.origin || [srcW / 2, srcH / 2];
  const fx = createFx(spec.mod, { x: origX, y: origY, palette });
  const frame = createFrame(srcW, srcH, 0, 0);
  fx.update(0.15);
  clearFrame(frame);
  fx.draw(frame);
  const out = new Uint8ClampedArray(srcW * srcH * 4);
  composite(frame, out, null, 1.0);
  // Confirm non-empty rendered alpha pixels!
  let nonZero = 0;
  for (let i = 3; i < out.length; i += 4) {
    if (out[i] > 0) nonZero++;
  }
  return nonZero > 0;
}

export const ALL_CURATED_PIXEL_FX_IDS = Object.keys(FX_REGISTRY) as PixelFxId[];
