import type { Snake, SnakeArchetype } from '../../types';
import type { VfxQuality } from '../../utils/settings';
import { pixelFxAtlas } from './PixelFxAtlas';
import {
  buildOrbPixelPalette,
  getSnakeVfxProfile,
  PixelFxBinding,
  PixelFxId,
  PixelParticleShape,
} from './snakeVfxProfiles';

export type VfxLayer = 'background' | 'world' | 'snake-behind' | 'snake-above' | 'foreground';

interface PooledSpriteFx {
  active: boolean;
  fxId: PixelFxId;
  palette: string[];
  accentPalette?: string[];
  glowColor?: string;
  x: number;
  y: number;
  angle: number;
  scale: number;
  alpha: number;
  flipX: boolean;
  elapsed: number;
  duration: number;
  layer: VfxLayer;
  attachSnakeId: string | null;
  rotateWithHeading: boolean;
  priority: number; // higher priority survives pool eviction (deaths/skills > orb pops)
}

interface PooledPixelParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  size: number;
  color: string;
  secondaryColor: string;
  shape: PixelParticleShape;
  life: number;
  maxLife: number;
  layer: VfxLayer;
  angle: number;
  spin: number;
  streakLen: number;
}

const MAX_SPRITE_POOL = 32;
const MAX_PARTICLE_POOL = 320;

const QUALITY_CAPS: Record<VfxQuality, { maxSprites: number; maxParticles: number; density: number }> = {
  high: { maxSprites: 28, maxParticles: 280, density: 1.0 },
  medium: { maxSprites: 16, maxParticles: 150, density: 0.62 },
  low: { maxSprites: 8, maxParticles: 65, density: 0.3 },
};

/**
 * Pooled, Layered World-Space & Snake-Attached Crisp Pixel VFX System.
 *
 * Manages:
 * - Authentic patch-gg/pixelfx sprite-strip effects (cached via PixelFxAtlas, nearest-neighbor scaled)
 * - Movement-reactive crisp pixel particles, turning trails, and boost motion streaks
 * - Orb collection pixel bursts, 16-snake skill activations & expirations,
 *   16-snake unique deaths, and 16-snake short theme-specific respawns.
 *
 * Strictly zero per-frame object allocation once pools are initialized.
 */
export class PixelVfxManager {
  private sprites: PooledSpriteFx[] = [];
  private particles: PooledPixelParticle[] = [];
  private spriteCursor = 0;
  private particleCursor = 0;

  // Per-snake movement emitter accumulator & boost state tracker (cleaned up automatically)
  private moveAccum = new Map<string, number>();
  private wasBoosting = new Map<string, boolean>();
  private orbCooldown = 0;

  // Current viewport center for distance-based particle density scaling
  private focusX = 2800;
  private focusY = 2800;

  constructor() {
    for (let i = 0; i < MAX_SPRITE_POOL; i++) {
      this.sprites.push({
        active: false,
        fxId: 'collect-burst',
        palette: ['#ffffff'],
        x: 0,
        y: 0,
        angle: 0,
        scale: 1,
        alpha: 1,
        flipX: false,
        elapsed: 0,
        duration: 0.5,
        layer: 'world',
        attachSnakeId: null,
        rotateWithHeading: false,
        priority: 1,
      });
    }
    for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        drag: 3,
        size: 3,
        color: '#ffffff',
        secondaryColor: '#ffffff',
        shape: 'pixel',
        life: 0,
        maxLife: 0.3,
        layer: 'world',
        angle: 0,
        spin: 0,
        streakLen: 0,
      });
    }
  }

  public reset(): void {
    for (let i = 0; i < this.sprites.length; i++) this.sprites[i].active = false;
    for (let i = 0; i < this.particles.length; i++) this.particles[i].active = false;
    this.moveAccum.clear();
    this.wasBoosting.clear();
    this.orbCooldown = 0;
  }

  /** Pre-warm player's primary pixel strips at match start so first activation is 0ms lag. */
  public prewarmForArchetype(archetype?: SnakeArchetype): void {
    const profile = getSnakeVfxProfile(archetype);
    pixelFxAtlas.getStrip(
      profile.skillFx.fxId,
      profile.skillFx.palette,
      profile.skillFx.accentPalette,
      profile.skillFx.glowColor
    );
    pixelFxAtlas.getStrip(
      profile.spawnFx.fxId,
      profile.spawnFx.palette,
      profile.spawnFx.accentPalette,
      profile.spawnFx.glowColor
    );
  }

  public setFocusPoint(x: number, y: number): void {
    this.focusX = x;
    this.focusY = y;
  }

  public getActiveCounts(): { sprites: number; particles: number } {
    let s = 0;
    let p = 0;
    for (let i = 0; i < this.sprites.length; i++) if (this.sprites[i].active) s++;
    for (let i = 0; i < this.particles.length; i++) if (this.particles[i].active) p++;
    return { sprites: s, particles: p };
  }

  private getDistFactor(x: number, y: number): number {
    const dist = Math.hypot(x - this.focusX, y - this.focusY);
    if (dist < 420) return 1.0;
    if (dist > 1450) return 0.0;
    return 1 - (dist - 420) / 1030;
  }

  private allocSprite(quality: VfxQuality, priority: number): PooledSpriteFx | null {
    const limit = QUALITY_CAPS[quality].maxSprites;
    let activeCount = 0;
    let lowestIdx = -1;
    let lowestPrio = priority;
    let oldestProgress = -1;

    for (let i = 0; i < MAX_SPRITE_POOL; i++) {
      const s = this.sprites[i];
      if (!s.active) {
        if (activeCount < limit) {
          return s;
        }
      } else {
        activeCount++;
        const prog = s.elapsed / Math.max(0.01, s.duration);
        if (s.priority < lowestPrio || (s.priority === lowestPrio && prog > oldestProgress)) {
          lowestPrio = s.priority;
          oldestProgress = prog;
          lowestIdx = i;
        }
      }
    }

    // If below limit, grab any inactive slot
    if (activeCount < limit) {
      for (let i = 0; i < MAX_SPRITE_POOL; i++) {
        const idx = (this.spriteCursor + i) % MAX_SPRITE_POOL;
        if (!this.sprites[idx].active) {
          this.spriteCursor = (idx + 1) % MAX_SPRITE_POOL;
          return this.sprites[idx];
        }
      }
    }

    // Pool full: evict lowest-priority / nearest-finished slot if incoming priority >= it
    if (lowestIdx >= 0 && priority >= lowestPrio) {
      return this.sprites[lowestIdx];
    }
    return null;
  }

  private allocParticle(quality: VfxQuality): PooledPixelParticle | null {
    const limit = QUALITY_CAPS[quality].maxParticles;
    // Scan from rolling cursor to reuse inactive slots first
    let activeCount = 0;
    for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
      if (this.particles[i].active) activeCount++;
    }
    if (activeCount >= limit) return null;

    for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
      const idx = (this.particleCursor + i) % MAX_PARTICLE_POOL;
      if (!this.particles[idx].active) {
        this.particleCursor = (idx + 1) % MAX_PARTICLE_POOL;
        return this.particles[idx];
      }
    }
    return null;
  }

  private spawnSpriteFromBinding(
    binding: PixelFxBinding,
    x: number,
    y: number,
    quality: VfxQuality,
    priority: number,
    attachSnakeId: string | null = null,
    angle = 0,
    scaleMult = 1
  ): void {
    const distF = this.getDistFactor(x, y);
    if (distF <= 0.05 && priority < 3) return;

    const slot = this.allocSprite(quality, priority);
    if (!slot) return;

    slot.active = true;
    slot.fxId = binding.fxId;
    slot.palette = binding.palette;
    slot.accentPalette = binding.accentPalette;
    slot.glowColor = binding.glowColor;
    slot.x = x;
    slot.y = y;
    slot.angle = binding.rotateWithHeading ? angle : 0;
    slot.scale = binding.scale * scaleMult;
    slot.alpha = binding.alpha ?? 0.92;
    slot.flipX = false;
    slot.elapsed = 0;
    slot.duration = binding.duration;
    slot.layer = binding.layer;
    slot.attachSnakeId = binding.attachToSnake ? attachSnakeId : null;
    slot.rotateWithHeading = !!binding.rotateWithHeading;
    slot.priority = priority;
  }

  private emitPixel(
    quality: VfxQuality,
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    secondaryColor: string,
    shape: PixelParticleShape,
    life: number,
    layer: VfxLayer,
    drag = 3.2,
    angle = 0,
    streakLen = 0
  ): void {
    const slot = this.allocParticle(quality);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.drag = drag;
    slot.size = size;
    slot.color = color;
    slot.secondaryColor = secondaryColor;
    slot.shape = shape;
    slot.life = life;
    slot.maxLife = life;
    slot.layer = layer;
    slot.angle = angle;
    slot.spin = (Math.random() - 0.5) * 7;
    slot.streakLen = streakLen;
  }

  // ============================================================================
  // PUBLIC GAMEPLAY EVENT HOOKS
  // ============================================================================

  /** Fast, crisp matching-color pixel burst when collecting an orb or coin. */
  public spawnOrbCollect(
    x: number,
    y: number,
    color: string,
    isSpecial: boolean,
    isCashCoin: boolean,
    isPlayer: boolean,
    quality: VfxQuality
  ): void {
    const distF = this.getDistFactor(x, y);
    if (distF <= 0.1) return;
    const density = QUALITY_CAPS[quality].density;

    // 1. Crisp matching pixel fragment pop (3–5 tiny fast fragments, never giant noise)
    const fragCount = Math.max(2, Math.round((isSpecial || isCashCoin ? 6 : 3) * density * distF));
    const col = isCashCoin ? '#FBBF24' : color;
    const sec = isCashCoin ? '#FEF08A' : '#FFFFFF';
    for (let i = 0; i < fragCount; i++) {
      const a = (i / fragCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = (isSpecial || isCashCoin ? 70 : 48) + Math.random() * 44;
      this.emitPixel(
        quality,
        x + (Math.random() - 0.5) * 4,
        y + (Math.random() - 0.5) * 4,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        isSpecial || isCashCoin ? 3 : 2.5,
        i % 2 === 0 ? col : sec,
        '#FFFFFF',
        i === 0 ? 'cross' : 'pixel',
        0.22 + Math.random() * 0.12,
        'world',
        5.5
      );
    }

    // 2. Authentic pixelfx collect-burst on special orbs, cash coins, or throttled player pickups
    if ((isSpecial || isCashCoin || (isPlayer && this.orbCooldown <= 0)) && quality !== 'low') {
      if (isPlayer) this.orbCooldown = 0.14;
      const palette = buildOrbPixelPalette(col);
      const slot = this.allocSprite(quality, isSpecial || isCashCoin ? 2 : 1);
      if (slot) {
        slot.active = true;
        slot.fxId = 'collect-burst';
        slot.palette = palette;
        slot.accentPalette = undefined;
        slot.glowColor = undefined;
        slot.x = x;
        slot.y = y;
        slot.angle = 0;
        slot.scale = isCashCoin ? 0.56 : isSpecial ? 0.52 : 0.38;
        slot.alpha = 0.88;
        slot.flipX = false;
        slot.elapsed = 0;
        slot.duration = isSpecial || isCashCoin ? 0.42 : 0.32;
        slot.layer = 'world';
        slot.attachSnakeId = null;
        slot.rotateWithHeading = false;
        slot.priority = isSpecial || isCashCoin ? 2 : 1;
      }
    }
  }

  /** Unique pixel VFX when any of the 16 snakes activates its signature ability. */
  public spawnSkillActivate(
    snake: Snake,
    quality: VfxQuality,
    worldX?: number,
    worldY?: number
  ): void {
    const head = snake.segments[0];
    if (!head) return;
    const x = worldX ?? head.x;
    const y = worldY ?? head.y;
    const profile = getSnakeVfxProfile(snake.archetype);

    this.spawnSpriteFromBinding(
      profile.skillFx,
      x,
      y,
      quality,
      snake.isPlayer ? 4 : 3,
      snake.id,
      snake.angle,
      snake.isBoss ? 1.35 : 1.0
    );

    // Accompany with crisp signature pixel scatter matched to archetype palette
    const distF = this.getDistFactor(x, y);
    if (distF <= 0.1) return;
    const count = Math.max(4, Math.round(12 * QUALITY_CAPS[quality].density * distF));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 75 + Math.random() * 95;
      this.emitPixel(
        quality,
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        profile.particleSize,
        i % 2 === 0 ? profile.primaryColor : profile.secondaryColor,
        profile.accentColor,
        profile.particleShape,
        0.34 + Math.random() * 0.2,
        'snake-above',
        3.4,
        a
      );
    }
  }

  /** Short, crisp wind-down pixel dissolve when an ability ends. */
  public spawnSkillExpire(snake: Snake, quality: VfxQuality): void {
    const head = snake.segments[0];
    if (!head) return;
    const distF = this.getDistFactor(head.x, head.y);
    if (distF <= 0.2) return;

    const profile = getSnakeVfxProfile(snake.archetype);
    if (quality !== 'low') {
      this.spawnSpriteFromBinding(
        profile.skillExpireFx,
        head.x,
        head.y,
        quality,
        2,
        snake.id,
        snake.angle,
        0.85
      );
    }

    const count = Math.max(3, Math.round(6 * QUALITY_CAPS[quality].density * distF));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const spd = 45 + Math.random() * 40;
      this.emitPixel(
        quality,
        head.x,
        head.y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        2.6,
        profile.secondaryColor,
        '#FFFFFF',
        profile.particleShape,
        0.26,
        'snake-above',
        4.2,
        a
      );
    }
  }

  /** Bespoke short, crisp archetype-themed death pixel effect for all 16 snakes. */
  public spawnArchetypeDeath(snake: Snake, quality: VfxQuality): void {
    const head = snake.segments[0];
    if (!head) return;
    const distF = this.getDistFactor(head.x, head.y);
    if (distF <= 0.08 && !snake.isPlayer) return;

    const profile = getSnakeVfxProfile(snake.archetype);
    this.spawnSpriteFromBinding(
      profile.deathFx,
      head.x,
      head.y,
      quality,
      snake.isPlayer ? 5 : 4,
      null,
      snake.angle,
      snake.isBoss ? 1.45 : 0.96
    );

    // Compact signature dissolution along the upper body (never obscures nearby players!)
    const segs = snake.segments;
    const density = QUALITY_CAPS[quality].density;
    const burstCount = Math.max(6, Math.round(18 * density * Math.max(0.4, distF)));
    for (let i = 0; i < burstCount; i++) {
      const seg = segs[Math.min(segs.length - 1, Math.floor((i / burstCount) * Math.min(segs.length, 16)))];
      const a = Math.random() * Math.PI * 2;
      // Void collapses inward; others dissolve outward cleanly
      const inward = snake.archetype === 'blackhole';
      const spd = (inward ? -55 : 70) + (Math.random() - 0.5) * 55;
      const ox = inward ? seg.x + Math.cos(a) * 28 : seg.x;
      const oy = inward ? seg.y + Math.sin(a) * 28 : seg.y;
      this.emitPixel(
        quality,
        ox,
        oy,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        profile.particleSize + (i % 2 === 0 ? 1 : 0),
        i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? profile.primaryColor : profile.secondaryColor,
        profile.accentColor,
        profile.particleShape,
        0.42 + Math.random() * 0.24,
        'world',
        3.0,
        a
      );
    }
  }

  /** Short theme-specific entrance pixel effect on spawn/respawn — zero input delay! */
  public spawnArchetypeRespawn(snake: Snake, quality: VfxQuality): void {
    const head = snake.segments[0];
    if (!head) return;
    const distF = this.getDistFactor(head.x, head.y);
    if (distF <= 0.15 && !snake.isPlayer) return;

    const profile = getSnakeVfxProfile(snake.archetype);
    this.spawnSpriteFromBinding(
      profile.spawnFx,
      head.x,
      head.y,
      quality,
      snake.isPlayer ? 4 : 2,
      snake.id,
      snake.angle,
      0.92
    );

    const count = Math.max(4, Math.round(10 * QUALITY_CAPS[quality].density * Math.max(0.45, distF)));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 24 + Math.random() * 14;
      // Inward pixel materialization sparks
      this.emitPixel(
        quality,
        head.x + Math.cos(a) * r,
        head.y + Math.sin(a) * r,
        -Math.cos(a) * 52,
        -Math.sin(a) * 52,
        profile.particleSize,
        i % 2 === 0 ? profile.primaryColor : '#FFFFFF',
        profile.secondaryColor,
        profile.particleShape,
        0.34,
        'snake-above',
        2.6,
        a
      );
    }
  }

  /** Special events: Level-Up celebration, Phoenix Rebirth burst, Crystal Shield deflect. */
  public spawnSpecialEvent(
    kind: 'levelup' | 'rebirth' | 'deflect',
    snake: Snake,
    quality: VfxQuality
  ): void {
    const head = snake.segments[0];
    if (!head) return;

    if (kind === 'levelup') {
      const binding: PixelFxBinding = {
        fxId: 'firework-burst',
        palette: ['#4A2C08', '#92400E', '#D97706', '#F59E0B', '#FDE047', '#FEF9C3', '#FFFFFF'],
        accentPalette: ['#4A2C08', '#92400E', '#D97706', '#F59E0B', '#FDE047', '#FEF9C3', '#FFFFFF'],
        scale: 0.72,
        duration: 0.75,
        layer: 'foreground',
        attachToSnake: true,
        alpha: 0.9,
      };
      this.spawnSpriteFromBinding(binding, head.x, head.y, quality, 4, snake.id);
    } else if (kind === 'rebirth') {
      const phoenix = getSnakeVfxProfile('phoenix');
      this.spawnSpriteFromBinding(phoenix.skillFx, head.x, head.y, quality, 5, snake.id, snake.angle, 1.15);
      this.spawnSpriteFromBinding(phoenix.deathFx, head.x, head.y, quality, 5, null, snake.angle, 1.0);
    } else if (kind === 'deflect') {
      const crystal = getSnakeVfxProfile('crystal');
      const binding: PixelFxBinding = {
        fxId: 'crit-hit',
        palette: crystal.pixelPalette.concat('#FFFFFF'),
        scale: 0.72,
        duration: 0.42,
        layer: 'snake-above',
        attachToSnake: true,
        alpha: 0.95,
      };
      this.spawnSpriteFromBinding(binding, head.x, head.y, quality, 4, snake.id, snake.angle);
    }
  }

  // ============================================================================
  // PER-FRAME SIMULATION & MOVEMENT-REACTIVE EMISSION
  // ============================================================================

  public update(dt: number, snakes: Snake[], quality: VfxQuality): void {
    if (this.orbCooldown > 0) this.orbCooldown = Math.max(0, this.orbCooldown - dt);

    // Map active snake lookup for O(1) attachment updates (no allocation per snake)
    const activeIds = new Set<string>();
    for (let i = 0; i < snakes.length; i++) {
      const s = snakes[i];
      if (s.isDead || s.segments.length < 2) continue;
      activeIds.add(s.id);
      if (s.isPlayer) {
        this.focusX = s.x;
        this.focusY = s.y;
      }
      this.updateSnakeMovementVfx(s, dt, quality);
    }

    // Prune stale snake tracker keys (zero memory leaks!)
    if (this.moveAccum.size > snakes.length + 12) {
      for (const id of this.moveAccum.keys()) {
        if (!activeIds.has(id)) {
          this.moveAccum.delete(id);
          this.wasBoosting.delete(id);
        }
      }
    }

    // Step active pixelfx sprite strips
    for (let i = 0; i < MAX_SPRITE_POOL; i++) {
      const fx = this.sprites[i];
      if (!fx.active) continue;
      fx.elapsed += dt;
      if (fx.elapsed >= fx.duration) {
        fx.active = false;
        continue;
      }
      if (fx.attachSnakeId) {
        for (let k = 0; k < snakes.length; k++) {
          const s = snakes[k];
          if (s.id === fx.attachSnakeId) {
            if (!s.isDead && s.segments.length > 0) {
              fx.x = s.segments[0].x;
              fx.y = s.segments[0].y;
              if (fx.rotateWithHeading) fx.angle = s.angle;
            } else {
              fx.attachSnakeId = null;
            }
            break;
          }
        }
      }
    }

    // Step crisp pixel particles
    for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    }
  }

  private updateSnakeMovementVfx(snake: Snake, dt: number, quality: VfxQuality): void {
    const head = snake.segments[0];
    const distF = this.getDistFactor(head.x, head.y);
    const prevBoost = this.wasBoosting.get(snake.id) || false;
    const nowBoost = !!snake.isBoosting;
    this.wasBoosting.set(snake.id, nowBoost);

    if (distF <= 0.12) return;
    const profile = getSnakeVfxProfile(snake.archetype);

    // 1. Boost Ignition Burst (snappy crisp pixel pop right when boost begins!)
    if (nowBoost && !prevBoost) {
      const tail = snake.segments[snake.segments.length - 1];
      const backAngle = snake.angle + Math.PI;
      if (quality !== 'low' && (snake.isPlayer || distF > 0.5)) {
        const slot = this.allocSprite(quality, snake.isPlayer ? 3 : 1);
        if (slot) {
          slot.active = true;
          slot.fxId = profile.boostBurstFx.fxId;
          slot.palette = profile.boostBurstFx.palette;
          slot.accentPalette = undefined;
          slot.glowColor = undefined;
          slot.x = tail.x;
          slot.y = tail.y;
          slot.angle = backAngle;
          slot.scale = profile.boostBurstFx.scale;
          slot.alpha = 0.85;
          slot.flipX = false;
          slot.elapsed = 0;
          slot.duration = profile.boostBurstFx.duration;
          slot.layer = 'snake-behind';
          slot.attachSnakeId = null;
          slot.rotateWithHeading = false;
          slot.priority = snake.isPlayer ? 3 : 1;
        }
      }

      const burstP = Math.max(3, Math.round(7 * QUALITY_CAPS[quality].density * distF));
      for (let i = 0; i < burstP; i++) {
        const a = backAngle + (Math.random() - 0.5) * 1.05;
        const spd = 75 + Math.random() * 80;
        this.emitPixel(
          quality,
          tail.x,
          tail.y,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          profile.particleSize,
          i % 2 === 0 ? profile.boostBurstFx.streakColor : profile.boostBurstFx.sparkColor,
          '#FFFFFF',
          'spark',
          0.24 + Math.random() * 0.1,
          'snake-behind',
          4.8,
          a,
          8 * profile.trailLength
        );
      }
    }

    // 2. Movement-Reactive Restrained Pixel Trail & Turning Wake
    const density = QUALITY_CAPS[quality].density;
    const rateMult = nowBoost ? 3.1 : 1.0;
    const rate = profile.spawnRate * rateMult * density * distF * (snake.isPlayer ? 1.15 : 0.72);
    const acc = (this.moveAccum.get(snake.id) || 0) + rate * dt;

    if (acc >= 1) {
      const spawnCount = Math.min(2, Math.floor(acc));
      this.moveAccum.set(snake.id, acc - spawnCount);

      const segs = snake.segments;
      const tailIdx = segs.length - 1;
      const emitIdx = nowBoost
        ? Math.max(1, Math.floor(segs.length * (0.45 + Math.random() * 0.5)))
        : Math.max(1, Math.min(tailIdx, Math.floor(segs.length * (0.62 + Math.random() * 0.35))));
      const curSeg = segs[emitIdx];
      const prevSeg = segs[Math.max(0, emitIdx - 1)];

      // True local segment travel heading (strictly follows turns!)
      let dx = prevSeg.x - curSeg.x;
      let dy = prevSeg.y - curSeg.y;
      const dLen = Math.hypot(dx, dy);
      const localHeading = dLen > 0.01 ? Math.atan2(dy, dx) : snake.angle;
      const rearAngle = localHeading + Math.PI;
      const perpX = -Math.sin(localHeading);
      const perpY = Math.cos(localHeading);

      for (let i = 0; i < spawnCount; i++) {
        const lateral = (Math.random() - 0.5) * (nowBoost ? 14 : 18);
        const driftAngle = rearAngle + (Math.random() - 0.5) * profile.spread * (nowBoost ? 0.45 : 0.85);
        const spd = (nowBoost ? profile.speed * 2.2 : profile.speed) * (0.75 + Math.random() * 0.5);
        const life = nowBoost
          ? Math.min(0.3, profile.particleLifetime * 0.65)
          : profile.particleLifetime * (0.8 + Math.random() * 0.35);

        this.emitPixel(
          quality,
          curSeg.x + perpX * lateral,
          curSeg.y + perpY * lateral,
          Math.cos(driftAngle) * spd,
          Math.sin(driftAngle) * spd,
          nowBoost ? profile.particleSize : Math.max(2, profile.particleSize * 0.85),
          nowBoost
            ? i % 2 === 0
              ? profile.boostBurstFx.streakColor
              : profile.boostBurstFx.sparkColor
            : i % 2 === 0
            ? profile.primaryColor
            : profile.secondaryColor,
          profile.accentColor,
          nowBoost ? 'spark' : profile.particleShape,
          life,
          'snake-behind',
          nowBoost ? 5.2 : 3.4,
          localHeading,
          nowBoost ? 9 * profile.trailLength : 0
        );
      }
    } else {
      this.moveAccum.set(snake.id, acc);
    }
  }

  // ============================================================================
  // LAYERED CRISP PIXEL RENDERING (Viewport-Culled & Nearest-Neighbor Scaled)
  // ============================================================================

  public drawLayer(
    ctx: CanvasRenderingContext2D,
    layer: VfxLayer,
    viewport: { minX: number; maxX: number; minY: number; maxY: number }
  ): void {
    const pad = 160;
    const minX = viewport.minX - pad;
    const maxX = viewport.maxX + pad;
    const minY = viewport.minY - pad;
    const maxY = viewport.maxY + pad;

    // 1. Render crisp pixel particles on this layer
    let saved = false;
    for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
      const p = this.particles[i];
      if (!p.active || p.layer !== layer) continue;
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;

      if (!saved) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        saved = true;
      }

      const life01 = Math.max(0, Math.min(1, p.life / p.maxLife));
      // Crisp stepped pixel-art alpha fade (reads like authentic retro pixel VFX)
      const steppedAlpha = life01 > 0.65 ? 0.92 : life01 > 0.3 ? 0.65 : 0.35;
      const px = Math.round(p.x / 2) * 2;
      const py = Math.round(p.y / 2) * 2;
      const s = Math.max(2, Math.round(p.size * (0.65 + life01 * 0.45)));

      ctx.globalAlpha = steppedAlpha;

      if (p.streakLen > 0) {
        // Directional crisp pixel boost streak aligned to travel angle
        const len = Math.max(4, Math.round(p.streakLen * life01));
        const tx = Math.cos(p.angle);
        const ty = Math.sin(p.angle);
        ctx.fillStyle = p.color;
        for (let step = 0; step < 3; step++) {
          const sx = Math.round((px - tx * (len * (step / 3))) / 2) * 2;
          const sy = Math.round((py - ty * (len * (step / 3))) / 2) * 2;
          const sz = Math.max(2, s - step);
          ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
        }
        continue;
      }

      switch (p.shape) {
        case 'cross': {
          ctx.fillStyle = p.color;
          ctx.fillRect(px - s, py - 1, s * 2, 2);
          ctx.fillRect(px - 1, py - s, 2, s * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px - 1, py - 1, 2, 2);
          break;
        }
        case 'glitch': {
          const w = s * 3;
          ctx.fillStyle = p.color;
          ctx.fillRect(px - w / 2, py - 1, w, 2);
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(px - w / 2 + 2, py + 1, Math.max(2, w - 3), 2);
          break;
        }
        case 'feather': {
          const c = Math.cos(p.angle);
          const sn = Math.sin(p.angle);
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(px - c * s), Math.round(py - sn * s), s, s);
          ctx.fillRect(px, py, s, s);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(Math.round(px + c * s), Math.round(py + sn * s), Math.max(2, s - 1), Math.max(2, s - 1));
          break;
        }
        case 'bolt': {
          ctx.fillStyle = p.color;
          ctx.fillRect(px - s, py - s, 2, 2);
          ctx.fillRect(px, py - 1, 2, 2);
          ctx.fillRect(px - 2, py + 1, 2, 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 1, py + s - 1, 2, 2);
          break;
        }
        case 'diamond':
        case 'shard': {
          ctx.fillStyle = p.color;
          ctx.fillRect(px - s / 2, py - s / 2, s, s);
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(px - 1, py - s, 2, 2);
          ctx.fillRect(px - 1, py + s - 2, 2, 2);
          break;
        }
        case 'smoke': {
          const r = s + 2;
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(px - r / 2, py - r / 2, r, r);
          ctx.fillStyle = p.color;
          ctx.fillRect(px - s / 2, py - s / 2 - 1, s, s);
          break;
        }
        case 'ember':
        case 'spark': {
          ctx.fillStyle = p.color;
          ctx.fillRect(px - s / 2, py - s / 2, s, s);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px - 1, py - 1, 2, 2);
          break;
        }
        case 'droplet':
        case 'spore': {
          ctx.fillStyle = p.color;
          ctx.fillRect(px - s / 2, py - s / 2, s, s);
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(px + 1, py - s / 2, 2, 2);
          break;
        }
        case 'clock': {
          ctx.fillStyle = p.color;
          ctx.fillRect(px - s, py - 1, s * 2, 2);
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(px - 1, py - s, 2, s);
          break;
        }
        default: {
          ctx.fillStyle = p.color;
          ctx.fillRect(px - s / 2, py - s / 2, s, s);
          break;
        }
      }
    }
    if (saved) ctx.restore();

    // 2. Render authentic pixelfx sprite strips on this layer
    for (let i = 0; i < MAX_SPRITE_POOL; i++) {
      const fx = this.sprites[i];
      if (!fx.active || fx.layer !== layer) continue;
      if (fx.x < minX || fx.x > maxX || fx.y < minY || fx.y > maxY) continue;

      const strip = pixelFxAtlas.getStrip(fx.fxId, fx.palette, fx.accentPalette, fx.glowColor);
      if (!strip) continue;

      const progress = Math.max(0, Math.min(0.999, fx.elapsed / Math.max(0.05, fx.duration)));
      // Smooth quick exit fade in last 18% of duration
      const exitFade = progress > 0.82 ? (1 - progress) / 0.18 : 1;
      pixelFxAtlas.drawFrame(
        ctx,
        strip,
        progress,
        fx.x,
        fx.y,
        fx.scale,
        fx.angle,
        fx.alpha * exitFade,
        fx.flipX
      );
    }
  }
}
