import {
  AbilityZone,
  CombatFeedbackBanner,
  DamagePopup,
  ExplosionEffect,
  FoodItem,
  Particle,
  ShadowClone,
  Snake,
  SnakeArchetype,
  TrailHazard,
} from '../../types';
import { getSnakeAbilityConfig } from './abilityConfig';
import { playAbilitySound, playExplosionSound, playShieldDeflectSound } from '../../utils/audio';

export interface AbilityEngineContext {
  worldSize: number;
  snakes: Snake[];
  foods: FoodItem[];
  trailHazards: TrailHazard[];
  abilityZones: AbilityZone[];
  shadowClones: ShadowClone[];
  explosions: ExplosionEffect[];
  particles: Particle[];
  damagePopups: DamagePopup[];
  nextId: () => number;
  applyDamage: (
    target: Snake,
    damage: number,
    attackerId: string,
    abilityName?: string,
    hitAngle?: number
  ) => void;
  pushFeedback: (banner: Omit<CombatFeedbackBanner, 'id' | 'time'>) => void;
  triggerCameraShake: (intensity: number) => void;
  onAbilityActivated?: (snake: Snake, worldX?: number, worldY?: number) => void;
  onAbilityExpired?: (snake: Snake) => void;
  onSpecialVfx?: (kind: 'rebirth' | 'deflect', snake: Snake) => void;
  onWorldSkillImpact?: (archetype: SnakeArchetype, x: number, y: number, ownerId: string) => void;
}

/**
 * Modular Skill-Based Ability Execution Engine.
 * Handles all 16 distinct snake signature abilities, area zones, shadow clones,
 * telegraphs, counterplay expirations, and bespoke particle effects.
 */
export class AbilitySystem {
  public static activate(ctx: AbilityEngineContext, snake: Snake): boolean {
    if (snake.isDead) return false;
    if ((snake.abilityCooldownTimer || 0) > 0) return false;

    const archetype = snake.archetype || 'cyber';
    const cfg = getSnakeAbilityConfig(archetype);
    const { params } = cfg;
    const head = snake.segments[0];
    if (!head) return false;

    snake.abilityActiveTimer = params.duration;
    snake.abilityCooldownTimer = params.cooldown;
    snake.abilityStartFlash = 0.4;

    playAbilitySound(archetype);
    let fxX = head.x;
    let fxY = head.y;

    if (snake.isPlayer) {
      ctx.pushFeedback({
        kind: 'skill',
        title: cfg.activeName,
        color: cfg.themeColor,
      });
    }

    switch (archetype) {
      case 'angel': {
        // ANGEL — Celestial Dash: luminous forward surge with graze grace
        snake.dashAngle = snake.angle;
        for (let k = 0; k < 20; k++) {
          const a = snake.angle + Math.PI + (Math.random() - 0.5) * 1.4;
          const spd = 2.5 + Math.random() * 5;
          ctx.particles.push({
            x: head.x,
            y: head.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            color: k % 2 === 0 ? '#fef08a' : '#facc15',
            size: 4 + Math.random() * 2.5,
            life: 26,
            maxLife: 26,
            shape: 'feather',
            rotation: a,
            vRot: (Math.random() - 0.5) * 0.14,
          });
        }
        break;
      }

      case 'devil': {
        // DEVIL — Infernal Rage: aggressive crimson aura + burst ring
        ctx.explosions.push({
          id: ctx.nextId(),
          x: head.x,
          y: head.y,
          radius: 18,
          maxRadius: params.radius,
          color: '#ef4444',
          alpha: 0.9,
          duration: 360,
          elapsed: 0,
          style: 'plasma',
        });
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          const spd = 3.5 + Math.random() * 4.5;
          ctx.particles.push({
            x: head.x,
            y: head.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            color: k % 3 === 0 ? '#f97316' : '#ef4444',
            size: 4 + Math.random() * 2,
            life: 24,
            maxLife: 24,
            shape: 'retro-flame-pixel',
          });
        }
        if (snake.isPlayer) ctx.triggerCameraShake(4);
        break;
      }

      case 'blackhole': {
        // VOID — Void Blink: telegraphed directional spatial warp
        const pad = 42;
        const targetX = Math.max(pad, Math.min(ctx.worldSize - pad, head.x + Math.cos(snake.angle) * params.range));
        const targetY = Math.max(pad, Math.min(ctx.worldSize - pad, head.y + Math.sin(snake.angle) * params.range));
        snake.blinkOriginX = head.x;
        snake.blinkOriginY = head.y;
        snake.blinkTargetX = targetX;
        snake.blinkTargetY = targetY;
        snake.blinkTelegraphTimer = params.telegraphDelay || 0.16;

        // Departure & arrival rifts so rivals can read the exit
        ctx.abilityZones.push(
          {
            id: ctx.nextId(),
            ownerId: snake.id,
            type: 'void_rift',
            x: head.x,
            y: head.y,
            radius: 38,
            maxRadius: 48,
            duration: 0.55,
            maxDuration: 0.55,
            color: '#a855f7',
            accentColor: '#e9d5ff',
          },
          {
            id: ctx.nextId(),
            ownerId: snake.id,
            type: 'void_rift',
            x: targetX,
            y: targetY,
            radius: 42,
            maxRadius: 54,
            duration: 0.65,
            maxDuration: 0.65,
            color: '#c084fc',
            accentColor: '#ffffff',
          }
        );
        break;
      }

      case 'robot': {
        // ROBOT — Overdrive: turbo boost + turn response + orb suction (followed by cooling vent)
        snake.isOverheated = false;
        snake.overheatTimer = 0;
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * Math.PI * 2;
          ctx.particles.push({
            x: head.x,
            y: head.y,
            vx: Math.cos(a) * 5,
            vy: Math.sin(a) * 5,
            color: '#38bdf8',
            size: 3.5,
            life: 20,
            maxLife: 20,
            shape: 'lightning',
          });
        }
        break;
      }

      case 'dragon': {
        // DRAGON — Dragon Breath: sustained forward fire cone handled in tick()
        for (let k = 0; k < 16; k++) {
          const spread = (Math.random() - 0.5) * 0.9;
          const a = snake.angle + spread;
          const spd = 6 + Math.random() * 5;
          ctx.particles.push({
            x: head.x + Math.cos(snake.angle) * 18,
            y: head.y + Math.sin(snake.angle) * 18,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            color: k % 2 === 0 ? '#10b981' : '#f59e0b',
            size: 4.5,
            life: 20,
            maxLife: 20,
            shape: 'retro-flame-pixel',
          });
        }
        break;
      }

      case 'cyber': {
        // CYBER — Pulse Wave: expanding radial EMP shock ring
        ctx.abilityZones.push({
          id: ctx.nextId(),
          ownerId: snake.id,
          type: 'pulse_wave',
          x: head.x,
          y: head.y,
          radius: 26,
          maxRadius: params.radius,
          duration: params.duration,
          maxDuration: params.duration,
          color: '#06b6d4',
          accentColor: '#a5f3fc',
          strength: params.strength,
        });
        for (let k = 0; k < 20; k++) {
          const a = (k / 20) * Math.PI * 2;
          ctx.particles.push({
            x: head.x + Math.cos(a) * 24,
            y: head.y + Math.sin(a) * 24,
            vx: Math.cos(a) * 7,
            vy: Math.sin(a) * 7,
            color: '#22d3ee',
            size: 3.5,
            life: 18,
            maxLife: 18,
            shape: 'binary',
            text: k % 2 === 0 ? '1' : '0',
          });
        }
        if (snake.isPlayer) ctx.triggerCameraShake(5);
        break;
      }

      case 'phoenix': {
        // PHOENIX — Rebirth active Solar Flare: cleanses hazards & shoves rivals
        ctx.explosions.push({
          id: ctx.nextId(),
          x: head.x,
          y: head.y,
          radius: 20,
          maxRadius: params.radius,
          color: '#f97316',
          alpha: 0.95,
          duration: 420,
          elapsed: 0,
          style: 'plasma',
        });

        // Cleanse rival hazards within radius
        for (let i = ctx.trailHazards.length - 1; i >= 0; i--) {
          const h = ctx.trailHazards[i];
          if (h.ownerId !== snake.id && Math.hypot(h.x - head.x, h.y - head.y) < params.radius) {
            ctx.trailHazards.splice(i, 1);
          }
        }

        // Push & scorch close enemies
        for (const other of ctx.snakes) {
          if (other.isDead || other.id === snake.id) continue;
          const oh = other.segments[0];
          const d = Math.hypot(oh.x - head.x, oh.y - head.y);
          if (d < params.radius && d > 1) {
            const pushAng = Math.atan2(oh.y - head.y, oh.x - head.x);
            const pushDist = (params.secondaryStrength || 105) * (1 - d / params.radius);
            other.x = Math.max(30, Math.min(ctx.worldSize - 30, other.x + Math.cos(pushAng) * pushDist));
            other.y = Math.max(30, Math.min(ctx.worldSize - 30, other.y + Math.sin(pushAng) * pushDist));
            ctx.applyDamage(other, params.strength, snake.id, 'Rebirth Flare', pushAng);
          }
        }
        if (snake.isPlayer) ctx.triggerCameraShake(5);
        break;
      }

      case 'frost': {
        // FROST — Frost Field: anchored crystalline freeze zone
        ctx.abilityZones.push({
          id: ctx.nextId(),
          ownerId: snake.id,
          type: 'frost_field',
          x: head.x,
          y: head.y,
          radius: params.radius,
          maxRadius: params.radius,
          duration: params.duration,
          maxDuration: params.duration,
          color: '#38bdf8',
          accentColor: '#e0f2fe',
          strength: params.strength,
        });
        for (let k = 0; k < 22; k++) {
          const a = (k / 22) * Math.PI * 2;
          const spd = 2.5 + Math.random() * 5.5;
          ctx.particles.push({
            x: head.x,
            y: head.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            color: '#bae6fd',
            size: 4.5,
            life: 28,
            maxLife: 28,
            shape: 'snowflake',
          });
        }
        break;
      }

      case 'venom': {
        // VENOM — Toxic Trail: immediate caustic burst + dense trail pools during duration
        snake.trailDropTimer = 0;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          ctx.trailHazards.push({
            id: ctx.nextId(),
            ownerId: snake.id,
            x: head.x + Math.cos(a) * 44,
            y: head.y + Math.sin(a) * 44,
            radius: params.radius,
            type: 'toxic',
            duration: params.secondaryStrength || 5.0,
            maxDuration: params.secondaryStrength || 5.0,
            color: '#84cc16',
          });
        }
        break;
      }

      case 'storm': {
        // STORM — Thunder Strike: telegraphed lightning bolt ahead or onto closest rival head
        let strikeX = head.x + Math.cos(snake.angle) * params.range;
        let strikeY = head.y + Math.sin(snake.angle) * params.range;
        let closestDist = 320;
        for (const other of ctx.snakes) {
          if (other.isDead || other.id === snake.id) continue;
          const oh = other.segments[0];
          const d = Math.hypot(oh.x - head.x, oh.y - head.y);
          if (d < closestDist) {
            closestDist = d;
            // Lead slightly along target heading for skill play
            strikeX = oh.x + Math.cos(other.angle) * 28;
            strikeY = oh.y + Math.sin(other.angle) * 28;
          }
        }
        strikeX = Math.max(50, Math.min(ctx.worldSize - 50, strikeX));
        strikeY = Math.max(50, Math.min(ctx.worldSize - 50, strikeY));

        const delay = params.telegraphDelay || 0.52;
        ctx.abilityZones.push({
          id: ctx.nextId(),
          ownerId: snake.id,
          type: 'thunder_strike',
          x: strikeX,
          y: strikeY,
          radius: params.radius,
          maxRadius: params.radius,
          duration: delay + 0.45,
          maxDuration: delay + 0.45,
          delayTimer: delay,
          maxDelay: delay,
          triggered: false,
          color: '#3b82f6',
          accentColor: '#bfdbfe',
          strength: params.strength,
        });
        break;
      }

      case 'phantom': {
        // PHANTOM — Phase Shift: intangible spectral glide
        snake.isPhasing = true;
        for (let k = 0; k < 18; k++) {
          const a = Math.random() * Math.PI * 2;
          ctx.particles.push({
            x: head.x + (Math.random() - 0.5) * 24,
            y: head.y + (Math.random() - 0.5) * 24,
            vx: Math.cos(a) * 2.4,
            vy: Math.sin(a) * 2.4,
            color: '#818cf8',
            size: 4,
            life: 24,
            maxLife: 24,
            shape: 'circle',
          });
        }
        break;
      }

      case 'vampire': {
        // VAMPIRE — Blood Hunt: lock nearest rival within range
        let bestPrey: Snake | null = null;
        let bestDist = params.range;
        for (const other of ctx.snakes) {
          if (other.isDead || other.id === snake.id) continue;
          const d = Math.hypot(other.x - head.x, other.y - head.y);
          if (d < bestDist) {
            bestDist = d;
            bestPrey = other;
          }
        }
        snake.bloodHuntTargetId = bestPrey ? bestPrey.id : null;
        for (let k = 0; k < 16; k++) {
          const a = Math.random() * Math.PI * 2;
          ctx.particles.push({
            x: head.x,
            y: head.y,
            vx: Math.cos(a) * (2.5 + Math.random() * 3.5),
            vy: Math.sin(a) * (2.5 + Math.random() * 3.5),
            color: '#dc2626',
            size: 5,
            life: 24,
            maxLife: 24,
            shape: 'bat',
          });
        }
        break;
      }

      case 'chrono': {
        // CHRONO — Time Warp: golden temporal dome around snake
        snake.chronoBubbleActive = true;
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          ctx.particles.push({
            x: head.x + Math.cos(a) * 70,
            y: head.y + Math.sin(a) * 70,
            vx: -Math.sin(a) * 2,
            vy: Math.cos(a) * 2,
            color: '#f59e0b',
            size: 5.5,
            life: 26,
            maxLife: 26,
            shape: 'gear',
            rotation: a,
            vRot: 0.12,
          });
        }
        break;
      }

      case 'ninja': {
        // NINJA — Shadow Clone: spawn autonomous mirrored decoy + brief smoke cloak
        snake.cloakTimer = params.strength; // 0.9s smoke cloak
        const cloneAngle = snake.angle + (Math.random() > 0.5 ? 0.52 : -0.52);
        const cloneSegCount = Math.min(18, Math.max(10, Math.floor(snake.segments.length * 0.65)));
        const cloneSegments = [];
        for (let i = 0; i < cloneSegCount; i++) {
          cloneSegments.push({
            x: head.x - Math.cos(cloneAngle) * (i * 14),
            y: head.y - Math.sin(cloneAngle) * (i * 14),
            angle: cloneAngle,
          });
        }

        ctx.shadowClones.push({
          id: ctx.nextId(),
          ownerId: snake.id,
          name: snake.name,
          skinId: snake.skinId,
          x: head.x,
          y: head.y,
          angle: cloneAngle,
          speed: snake.boostSpeed * 0.96,
          segments: cloneSegments,
          color: snake.color,
          accentColor: snake.accentColor,
          duration: params.secondaryStrength || 4.2,
          maxDuration: params.secondaryStrength || 4.2,
        });

        // Smoke puff at split point
        for (let k = 0; k < 22; k++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 1.5 + Math.random() * 4;
          ctx.particles.push({
            x: head.x + (Math.random() - 0.5) * 18,
            y: head.y + (Math.random() - 0.5) * 18,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            color: k % 2 === 0 ? '#94a3b8' : '#475569',
            size: 7 + Math.random() * 5,
            life: 32,
            maxLife: 32,
            shape: 'circle',
          });
        }
        break;
      }

      case 'crystal': {
        // CRYSTAL — Crystal Shield: deflects 1 lethal body crash & reflects knockback
        snake.crystalShieldCharges = params.strength;
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * Math.PI * 2;
          ctx.particles.push({
            x: head.x + Math.cos(a) * 34,
            y: head.y + Math.sin(a) * 34,
            vx: Math.cos(a) * 2.2,
            vy: Math.sin(a) * 2.2,
            color: '#67e8f9',
            size: 4,
            life: 24,
            maxLife: 24,
            shape: 'spark',
          });
        }
        break;
      }

      case 'alien': {
        // ALIEN — Gravity Well: deploy anchored cosmic singularity ahead
        const gx = Math.max(80, Math.min(ctx.worldSize - 80, head.x + Math.cos(snake.angle) * params.range));
        const gy = Math.max(80, Math.min(ctx.worldSize - 80, head.y + Math.sin(snake.angle) * params.range));
        fxX = gx;
        fxY = gy;
        ctx.abilityZones.push({
          id: ctx.nextId(),
          ownerId: snake.id,
          type: 'gravity_well',
          x: gx,
          y: gy,
          radius: params.radius,
          maxRadius: params.radius,
          duration: params.duration,
          maxDuration: params.duration,
          color: '#10b981',
          accentColor: '#a7f3d0',
          strength: params.strength,
        });
        break;
      }
    }

    ctx.onAbilityActivated?.(snake, fxX, fxY);
    return true;
  }

  /**
   * Attempts Crystal Shield deflection on an otherwise-lethal body crash.
   * Returns true if the crash was safely deflected!
   */
  public static tryCrystalCrashDeflect(
    ctx: AbilityEngineContext,
    snake: Snake,
    blockerX: number,
    blockerY: number
  ): boolean {
    if (snake.archetype !== 'crystal') return false;
    if ((snake.crystalShieldCharges || 0) <= 0 || (snake.abilityActiveTimer || 0) <= 0) return false;

    const head = snake.segments[0];
    snake.crystalShieldCharges = 0;
    snake.abilityActiveTimer = 0;
    snake.abilityEndFlash = 0.4;
    snake.invincibleTimer = 28; // ~0.46s safe separation frames

    const bounceAng = Math.atan2(head.y - blockerY, head.x - blockerX);
    const impulse = getSnakeAbilityConfig('crystal').params.secondaryStrength || 85;
    snake.x = Math.max(30, Math.min(ctx.worldSize - 30, head.x + Math.cos(bounceAng) * impulse));
    snake.y = Math.max(30, Math.min(ctx.worldSize - 30, head.y + Math.sin(bounceAng) * impulse));
    snake.angle = bounceAng;
    snake.targetAngle = bounceAng;
    head.x = snake.x;
    head.y = snake.y;

    if (snake.isPlayer) {
      playShieldDeflectSound();
      ctx.triggerCameraShake(6);
      ctx.pushFeedback({
        kind: 'dodge',
        title: 'Crystal deflect',
        detail: 'Crash absorbed',
        color: '#22d3ee',
      });
    }

    ctx.explosions.push({
      id: ctx.nextId(),
      x: head.x,
      y: head.y,
      radius: 16,
      maxRadius: 95,
      color: '#22d3ee',
      alpha: 0.9,
      duration: 300,
      elapsed: 0,
      style: 'standard',
    });

    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      ctx.particles.push({
        x: head.x,
        y: head.y,
        vx: Math.cos(a) * (4 + Math.random() * 4),
        vy: Math.sin(a) * (4 + Math.random() * 4),
        color: k % 2 === 0 ? '#22d3ee' : '#ffffff',
        size: 4.5,
        life: 24,
        maxLife: 24,
        shape: 'spark',
      });
    }

    ctx.onSpecialVfx?.('deflect', snake);
    return true;
  }

  /**
   * Attempts Phoenix Rebirth once per match on lethal elimination.
   */
  public static tryPhoenixRebirth(ctx: AbilityEngineContext, victim: Snake): boolean {
    if (victim.archetype !== 'phoenix' || victim.hasRevived) return false;

    const head = victim.segments[0];
    victim.hasRevived = true;
    victim.hp = Math.round(victim.maxHp * 0.75);
    victim.length = Math.max(10, victim.length * 0.65);
    victim.isDead = false;
    victim.invincibleTimer = 140; // ~2.3s rebirth grace
    victim.abilityStartFlash = 0.55;

    playExplosionSound();
    if (victim.isPlayer) {
      ctx.triggerCameraShake(8);
      ctx.pushFeedback({
        kind: 'rebirth',
        title: 'Phoenix rebirth',
        detail: 'Second chance active',
        color: '#f97316',
      });
    }

    ctx.explosions.push({
      id: ctx.nextId(),
      x: head.x,
      y: head.y,
      radius: 24,
      maxRadius: 250,
      color: '#f97316',
      alpha: 1,
      duration: 520,
      elapsed: 0,
      style: 'plasma',
    });

    for (const other of ctx.snakes) {
      if (other.isDead || other.id === victim.id) continue;
      const oh = other.segments[0];
      const d = Math.hypot(oh.x - head.x, oh.y - head.y);
      if (d < 250 && d > 1) {
        const ang = Math.atan2(oh.y - head.y, oh.x - head.x);
        other.x = Math.max(30, Math.min(ctx.worldSize - 30, other.x + Math.cos(ang) * 115));
        other.y = Math.max(30, Math.min(ctx.worldSize - 30, other.y + Math.sin(ang) * 115));
        ctx.applyDamage(other, 55, victim.id, 'Rebirth', ang);
      }
    }

    ctx.damagePopups.push({
      id: ctx.nextId(),
      x: head.x,
      y: head.y - 42,
      text: 'Rebirth',
      color: '#f97316',
      life: 65,
      maxLife: 65,
    });

    ctx.onSpecialVfx?.('rebirth', victim);
    return true;
  }

  /**
   * Per-snake tick for active ability behaviors, passives, and status timers.
   */
  public static tickSnake(ctx: AbilityEngineContext, snake: Snake, dt: number): void {
    const archetype = snake.archetype || 'cyber';
    const cfg = getSnakeAbilityConfig(archetype);
    const head = snake.segments[0];
    if (!head) return;

    // Cooldown & flash timers
    if ((snake.abilityCooldownTimer || 0) > 0) {
      snake.abilityCooldownTimer = Math.max(0, (snake.abilityCooldownTimer || 0) - dt);
    }
    if ((snake.abilityStartFlash || 0) > 0) {
      snake.abilityStartFlash = Math.max(0, (snake.abilityStartFlash || 0) - dt);
    }
    if ((snake.abilityEndFlash || 0) > 0) {
      snake.abilityEndFlash = Math.max(0, (snake.abilityEndFlash || 0) - dt);
    }

    // Void Blink delayed execution (0.16s readable telegraph)
    if (snake.blinkTelegraphTimer && snake.blinkTelegraphTimer > 0) {
      snake.blinkTelegraphTimer = Math.max(0, snake.blinkTelegraphTimer - dt);
      if (snake.blinkTelegraphTimer === 0 && snake.blinkTargetX !== undefined && snake.blinkTargetY !== undefined) {
        const dx = snake.blinkTargetX - head.x;
        const dy = snake.blinkTargetY - head.y;
        snake.x = snake.blinkTargetX;
        snake.y = snake.blinkTargetY;
        head.x = snake.blinkTargetX;
        head.y = snake.blinkTargetY;
        // Shift front 3 neck segments partway so body threads smoothly through portal
        for (let i = 1; i < Math.min(4, snake.segments.length); i++) {
          const factor = 1 - i * 0.25;
          snake.segments[i].x += dx * factor;
          snake.segments[i].y += dy * factor;
        }
        snake.invincibleTimer = Math.max(snake.invincibleTimer || 0, 14);
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          ctx.particles.push({
            x: head.x,
            y: head.y,
            vx: Math.cos(a) * 4.5,
            vy: Math.sin(a) * 4.5,
            color: k % 2 === 0 ? '#a855f7' : '#e9d5ff',
            size: 3.5,
            life: 20,
            maxLife: 20,
            shape: 'circle',
          });
        }
        ctx.onWorldSkillImpact?.('blackhole', head.x, head.y, snake.id);
      }
    }

    // Active ability ticking
    if ((snake.abilityActiveTimer || 0) > 0) {
      snake.abilityActiveTimer = Math.max(0, (snake.abilityActiveTimer || 0) - dt);

      if (archetype === 'angel') {
        if (Math.random() < 0.55) {
          ctx.particles.push({
            x: head.x + (Math.random() - 0.5) * 16,
            y: head.y + (Math.random() - 0.5) * 16,
            vx: -Math.cos(snake.angle) * 2.2,
            vy: -Math.sin(snake.angle) * 2.2,
            color: '#fef08a',
            size: 3.5,
            life: 16,
            maxLife: 16,
            shape: 'feather',
            rotation: snake.angle,
          });
        }
      } else if (archetype === 'devil') {
        // Infernal Rage: slight mass burn + close scorch aura
        if (snake.length > 9) {
          snake.length = Math.max(9, snake.length - 1.1 * dt);
        }
        const burnR = cfg.params.radius;
        const burnDmg = (cfg.params.secondaryStrength || 32) * dt;
        for (const other of ctx.snakes) {
          if (other.isDead || other.id === snake.id || (other.invincibleTimer || 0) > 0) continue;
          const d = Math.hypot(other.segments[0].x - head.x, other.segments[0].y - head.y);
          if (d < burnR) {
            ctx.applyDamage(other, burnDmg, snake.id, 'Infernal Rage');
          }
        }
        if (Math.random() < 0.5) {
          const a = Math.random() * Math.PI * 2;
          ctx.particles.push({
            x: head.x + Math.cos(a) * (18 + Math.random() * 34),
            y: head.y + Math.sin(a) * (18 + Math.random() * 34),
            vx: (Math.random() - 0.5) * 2.5,
            vy: -1.5 - Math.random() * 2,
            color: Math.random() > 0.4 ? '#ef4444' : '#f97316',
            size: 3.5,
            life: 18,
            maxLife: 18,
            shape: 'retro-flame-pixel',
          });
        }
      } else if (archetype === 'robot') {
        // Robot Overdrive: magnetic orb suction + electric exhaust
        const magnetR = cfg.params.radius;
        for (const food of ctx.foods) {
          const d = Math.hypot(head.x - food.x, head.y - food.y);
          if (d < magnetR && d > 8) {
            const ang = Math.atan2(head.y - food.y, head.x - food.x);
            food.x += Math.cos(ang) * 5.2 * (dt * 60);
            food.y += Math.sin(ang) * 5.2 * (dt * 60);
          }
        }
        if (Math.random() < 0.45) {
          ctx.particles.push({
            x: head.x + (Math.random() - 0.5) * 18,
            y: head.y + (Math.random() - 0.5) * 18,
            vx: -Math.cos(snake.angle) * 4,
            vy: -Math.sin(snake.angle) * 4,
            color: '#38bdf8',
            size: 3,
            life: 14,
            maxLife: 14,
            shape: 'lightning',
          });
        }
      } else if (archetype === 'dragon') {
        // Dragon Breath: sweeping forward fire cone
        const range = cfg.params.range;
        const halfCone = (cfg.params.radius * Math.PI) / 180;
        const dmg = cfg.params.strength * dt;
        const pushForce = (cfg.params.secondaryStrength || 2.2) * (dt * 60);

        for (let k = 0; k < 2; k++) {
          const spread = (Math.random() - 0.5) * halfCone * 1.75;
          const pa = head.angle + spread;
          const spd = 6.5 + Math.random() * 4.5;
          ctx.particles.push({
            x: head.x + Math.cos(head.angle) * 18,
            y: head.y + Math.sin(head.angle) * 18,
            vx: Math.cos(pa) * spd,
            vy: Math.sin(pa) * spd,
            color: Math.random() > 0.35 ? '#10b981' : '#f59e0b',
            size: 4 + Math.random() * 3,
            life: 18,
            maxLife: 18,
            shape: 'retro-flame-pixel',
          });
        }

        for (const other of ctx.snakes) {
          if (other.isDead || other.id === snake.id || (other.invincibleTimer || 0) > 0) continue;
          const oh = other.segments[0];
          const dist = Math.hypot(oh.x - head.x, oh.y - head.y);
          if (dist < range && dist > 1) {
            const toTarget = Math.atan2(oh.y - head.y, oh.x - head.x);
            let diff = Math.abs(toTarget - head.angle);
            while (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff < halfCone) {
              ctx.applyDamage(other, dmg, snake.id, 'Dragon Breath', toTarget);
              other.x = Math.max(30, Math.min(ctx.worldSize - 30, other.x + Math.cos(toTarget) * pushForce));
              other.y = Math.max(30, Math.min(ctx.worldSize - 30, other.y + Math.sin(toTarget) * pushForce));
            }
          }
        }
      } else if (archetype === 'venom') {
        // Venom Toxic Trail: drops dense caustic pools behind tail
        snake.trailDropTimer = (snake.trailDropTimer || 0) - dt;
        if (snake.trailDropTimer <= 0) {
          snake.trailDropTimer = 0.14;
          const tail = snake.segments[snake.segments.length - 1];
          ctx.trailHazards.push({
            id: ctx.nextId(),
            ownerId: snake.id,
            x: tail.x,
            y: tail.y,
            radius: cfg.params.radius,
            type: 'toxic',
            duration: cfg.params.secondaryStrength || 5.0,
            maxDuration: cfg.params.secondaryStrength || 5.0,
            color: '#84cc16',
          });
          if (ctx.trailHazards.length > 140) ctx.trailHazards.shift();
        }
      } else if (archetype === 'chrono') {
        // Chrono Time Warp: dilates all rival snakes within golden dome
        const r = cfg.params.radius;
        for (const other of ctx.snakes) {
          if (other.isDead || other.id === snake.id) continue;
          const d = Math.hypot(other.segments[0].x - head.x, other.segments[0].y - head.y);
          if (d < r) {
            other.chronoSlowTimer = 0.25;
          }
        }
        if (Math.random() < 0.25) {
          const a = Math.random() * Math.PI * 2;
          const dist = Math.random() * r * 0.88;
          ctx.particles.push({
            x: head.x + Math.cos(a) * dist,
            y: head.y + Math.sin(a) * dist,
            vx: -Math.sin(a) * 1.4,
            vy: Math.cos(a) * 1.4,
            color: '#f59e0b',
            size: 4,
            life: 20,
            maxLife: 20,
            shape: 'gear',
            rotation: a,
            vRot: 0.1,
          });
        }
      } else if (archetype === 'vampire') {
        // Vampire Blood Hunt: crimson siphon aura when closing in on prey
        const auraR = cfg.params.radius;
        const siphonDmg = (cfg.params.secondaryStrength || 24) * dt;
        for (const other of ctx.snakes) {
          if (other.isDead || other.id === snake.id || (other.invincibleTimer || 0) > 0) continue;
          const d = Math.hypot(other.segments[0].x - head.x, other.segments[0].y - head.y);
          if (d < auraR) {
            ctx.applyDamage(other, siphonDmg, snake.id, 'Blood Hunt');
            snake.hp = Math.min(snake.maxHp, snake.hp + siphonDmg * 0.65);
          }
        }
      }

      // Handle ability expiration cleanly
      if (snake.abilityActiveTimer === 0) {
        snake.abilityEndFlash = 0.35;
        ctx.onAbilityExpired?.(snake);
        if (archetype === 'phantom') snake.isPhasing = false;
        else if (archetype === 'crystal') snake.crystalShieldCharges = 0;
        else if (archetype === 'chrono') snake.chronoBubbleActive = false;
        else if (archetype === 'vampire') snake.bloodHuntTargetId = null;
        else if (archetype === 'robot') {
          snake.isOverheated = true;
          snake.overheatTimer = cfg.params.secondaryStrength || 1.4;
          for (let k = 0; k < 10; k++) {
            ctx.particles.push({
              x: head.x,
              y: head.y,
              vx: (Math.random() - 0.5) * 3,
              vy: -1.2 - Math.random() * 2.5,
              color: '#94a3b8',
              size: 4.5,
              life: 24,
              maxLife: 24,
              shape: 'circle',
            });
          }
        }
      }
    }

    // Status timer decays
    if (snake.isOverheated && snake.overheatTimer && snake.overheatTimer > 0) {
      snake.overheatTimer = Math.max(0, snake.overheatTimer - dt);
      if (snake.overheatTimer === 0) snake.isOverheated = false;
    }
    if (snake.empDisruptTimer && snake.empDisruptTimer > 0) {
      snake.empDisruptTimer = Math.max(0, snake.empDisruptTimer - dt);
    }
    if (snake.stunTimer && snake.stunTimer > 0) {
      snake.stunTimer = Math.max(0, snake.stunTimer - dt);
    }
    if (snake.chronoSlowTimer && snake.chronoSlowTimer > 0) {
      snake.chronoSlowTimer = Math.max(0, snake.chronoSlowTimer - dt);
    }
    if (snake.cloakTimer && snake.cloakTimer > 0) {
      snake.cloakTimer = Math.max(0, snake.cloakTimer - dt);
    }
    if (snake.freezeTimer && snake.freezeTimer > 0) {
      snake.freezeTimer = Math.max(0, snake.freezeTimer - dt);
      if (snake.freezeTimer === 0) snake.freezeLevel = 0;
    }
    if (snake.poisonTimer && snake.poisonTimer > 0) {
      snake.poisonTimer = Math.max(0, snake.poisonTimer - dt);
      const dmg = (snake.poisonDamagePerSec || 22) * dt;
      ctx.applyDamage(snake, dmg, snake.poisonAttackerId || '', 'Toxic Trail');
      if (snake.length > 8) snake.length = Math.max(8, snake.length - 0.55 * dt);
      if (Math.random() < 0.16) {
        ctx.particles.push({
          x: head.x + (Math.random() - 0.5) * 18,
          y: head.y + (Math.random() - 0.5) * 18,
          vx: 0,
          vy: -1.1,
          color: '#84cc16',
          size: 3,
          life: 14,
          maxLife: 14,
          shape: 'acid',
        });
      }
    }

    // Subtle Archetype Passives
    if (archetype === 'angel') {
      const sinceDmg = (performance.now() - (snake.lastDamageTakenTime || 0)) / 1000;
      if (sinceDmg > 3.0 && snake.hp < snake.maxHp) {
        snake.hp = Math.min(snake.maxHp, snake.hp + 5.0 * dt);
      }
    } else if (archetype === 'robot') {
      snake.autoRepairTimer = (snake.autoRepairTimer || 4.5) - dt;
      if (snake.autoRepairTimer <= 0) {
        snake.autoRepairTimer = 4.5;
        if (snake.hp < snake.maxHp) snake.hp = Math.min(snake.maxHp, snake.hp + 10);
      }
    } else if (archetype === 'blackhole') {
      // Event Horizon gentle orb pull
      for (const food of ctx.foods) {
        const d = Math.hypot(head.x - food.x, head.y - food.y);
        if (d < 85 && d > 12) {
          const ang = Math.atan2(head.y - food.y, head.x - food.x);
          food.x += Math.cos(ang) * 2.2 * (dt * 60);
          food.y += Math.sin(ang) * 2.2 * (dt * 60);
        }
      }
    } else if ((archetype === 'phoenix' || archetype === 'venom') && snake.isBoosting) {
      // Passive light wake when boosting
      snake.trailDropTimer = (snake.trailDropTimer || 0) - dt;
      if (snake.trailDropTimer <= 0) {
        snake.trailDropTimer = 0.28;
        const tail = snake.segments[snake.segments.length - 1];
        ctx.trailHazards.push({
          id: ctx.nextId(),
          ownerId: snake.id,
          x: tail.x,
          y: tail.y,
          radius: 18,
          type: archetype === 'phoenix' ? 'fire' : 'toxic',
          duration: 2.0,
          maxDuration: 2.0,
          color: archetype === 'phoenix' ? '#f97316' : '#84cc16',
        });
        if (ctx.trailHazards.length > 140) ctx.trailHazards.shift();
      }
    }
  }

  /**
   * Update active world-space AbilityZones (Frost Field, Gravity Well, Thunder Strike, Pulse Wave, Boss Shockwave)
   */
  public static tickZones(ctx: AbilityEngineContext, dt: number): void {
    const dtScale = dt * 60;

    for (let i = ctx.abilityZones.length - 1; i >= 0; i--) {
      const z = ctx.abilityZones[i];
      z.duration -= dt;
      if (z.duration <= 0) {
        ctx.abilityZones.splice(i, 1);
        continue;
      }

      if (z.type === 'pulse_wave' || z.type === 'boss_shockwave') {
        const progress = 1 - z.duration / z.maxDuration;
        const prevR = z.radius;
        z.radius = 24 + (z.maxRadius - 24) * Math.min(1, progress * 1.15);

        for (const other of ctx.snakes) {
          if (other.isDead || other.id === z.ownerId) continue;
          const oh = other.segments[0];
          const d = Math.hypot(oh.x - z.x, oh.y - z.y);
          if (d >= prevR - 18 && d <= z.radius + 18 && d > 1) {
            const ang = Math.atan2(oh.y - z.y, oh.x - z.x);
            const knock = (z.strength || 85) * (other.archetype === 'robot' ? 0.7 : 1.0);
            other.x = Math.max(30, Math.min(ctx.worldSize - 30, other.x + Math.cos(ang) * knock * 0.45));
            other.y = Math.max(30, Math.min(ctx.worldSize - 30, other.y + Math.sin(ang) * knock * 0.45));
            other.isBoosting = false;
            if (z.type === 'pulse_wave') {
              const disrupt = other.archetype === 'chrono' ? 0.95 : 1.6;
              other.empDisruptTimer = Math.max(other.empDisruptTimer || 0, disrupt);
              ctx.applyDamage(other, 22, z.ownerId, 'Pulse Wave', ang);
            } else {
              ctx.applyDamage(other, 48, z.ownerId, 'Seismic Wave', ang);
            }
          }
        }
      } else if (z.type === 'frost_field') {
        for (const other of ctx.snakes) {
          if (other.isDead || other.id === z.ownerId || other.archetype === 'frost') continue;
          const d = Math.hypot(other.segments[0].x - z.x, other.segments[0].y - z.y);
          if (d < z.radius) {
            other.freezeLevel = 4;
            other.freezeTimer = Math.max(other.freezeTimer || 0, other.archetype === 'chrono' ? 0.35 : 0.65);
          }
        }
      } else if (z.type === 'gravity_well') {
        const pull = (z.strength || 3.2) * dtScale;
        for (const food of ctx.foods) {
          const d = Math.hypot(z.x - food.x, z.y - food.y);
          if (d < z.radius && d > 12) {
            const ang = Math.atan2(z.y - food.y, z.x - food.x);
            food.x += Math.cos(ang) * pull * 1.3;
            food.y += Math.sin(ang) * pull * 1.3;
          }
        }
        for (const other of ctx.snakes) {
          if (other.isDead || other.id === z.ownerId) continue;
          const oh = other.segments[0];
          const d = Math.hypot(z.x - oh.x, z.y - oh.y);
          if (d < z.radius && d > 24) {
            const falloff = 1 - d / z.radius;
            const ang = Math.atan2(z.y - oh.y, z.x - oh.x);
            const resist = other.archetype === 'robot' ? 0.7 : 1.0;
            other.x = Math.max(30, Math.min(ctx.worldSize - 30, other.x + Math.cos(ang) * pull * (0.45 + falloff * 0.75) * resist));
            other.y = Math.max(30, Math.min(ctx.worldSize - 30, other.y + Math.sin(ang) * pull * (0.45 + falloff * 0.75) * resist));
          }
        }
      } else if (z.type === 'thunder_strike' && !z.triggered) {
        z.delayTimer = Math.max(0, (z.delayTimer || 0) - dt);
        if (z.delayTimer === 0) {
          z.triggered = true;
          playExplosionSound();
          ctx.onWorldSkillImpact?.('storm', z.x, z.y, z.ownerId);
          ctx.explosions.push({
            id: ctx.nextId(),
            x: z.x,
            y: z.y,
            radius: 16,
            maxRadius: z.radius * 1.15,
            color: '#60a5fa',
            alpha: 0.95,
            duration: 340,
            elapsed: 0,
            style: 'plasma',
          });
          for (let k = 0; k < 20; k++) {
            const a = (k / 20) * Math.PI * 2;
            ctx.particles.push({
              x: z.x,
              y: z.y,
              vx: Math.cos(a) * (4 + Math.random() * 5),
              vy: Math.sin(a) * (4 + Math.random() * 5),
              color: k % 2 === 0 ? '#93c5fd' : '#ffffff',
              size: 4,
              life: 20,
              maxLife: 20,
              shape: 'lightning',
            });
          }
          for (const other of ctx.snakes) {
            if (other.isDead || other.id === z.ownerId) continue;
            const oh = other.segments[0];
            const d = Math.hypot(oh.x - z.x, oh.y - z.y);
            if (d < z.radius) {
              const stunDur = other.archetype === 'chrono' ? 0.5 : 0.85;
              other.stunTimer = Math.max(other.stunTimer || 0, stunDur);
              other.isBoosting = false;
              ctx.applyDamage(other, z.strength || 62, z.ownerId, 'Thunder Strike');
              if (other.isPlayer) ctx.triggerCameraShake(7);
            }
          }
        }
      }
    }
  }

  /**
   * Update Ninja autonomous Shadow Clones.
   */
  public static tickShadowClones(ctx: AbilityEngineContext, dt: number): void {
    const step = dt * 60;
    const segDist = 14;
    for (let i = ctx.shadowClones.length - 1; i >= 0; i--) {
      const clone = ctx.shadowClones[i];
      clone.duration -= dt;
      if (clone.duration <= 0) {
        // Puff of smoke on expiration
        const h = clone.segments[0];
        for (let k = 0; k < 10; k++) {
          ctx.particles.push({
            x: h.x,
            y: h.y,
            vx: (Math.random() - 0.5) * 3.5,
            vy: (Math.random() - 0.5) * 3.5,
            color: '#94a3b8',
            size: 6,
            life: 22,
            maxLife: 22,
            shape: 'circle',
          });
        }
        ctx.shadowClones.splice(i, 1);
        continue;
      }

      // Gentle serpentine weave so decoy looks convincingly alive
      clone.angle += Math.sin((clone.maxDuration - clone.duration) * 3.4) * 0.025 * step;
      clone.x = Math.max(30, Math.min(ctx.worldSize - 30, clone.x + Math.cos(clone.angle) * clone.speed * step));
      clone.y = Math.max(30, Math.min(ctx.worldSize - 30, clone.y + Math.sin(clone.angle) * clone.speed * step));

      const head = clone.segments[0];
      head.x = clone.x;
      head.y = clone.y;
      head.angle = clone.angle;

      for (let s = 1; s < clone.segments.length; s++) {
        const prev = clone.segments[s - 1];
        const cur = clone.segments[s];
        const dx = prev.x - cur.x;
        const dy = prev.y - cur.y;
        const d = Math.hypot(dx, dy);
        if (d > segDist) {
          const r = (d - segDist) / d;
          cur.x += dx * r;
          cur.y += dy * r;
          cur.angle = Math.atan2(dy, dx);
        }
      }
    }
  }
}
