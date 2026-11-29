import { AbilityZone, ShadowClone, Snake } from '../../types';
import { getSnakeAbilityConfig } from './abilityConfig';

interface ViewportBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Draws world-space Arena Ability Zones (Frost Field, Gravity Well, Thunder Strike
 * telegraphs + bolts, Pulse Wave EMP rings, Void Rifts, Boss Seismic Shockwaves).
 */
export function drawAbilityZones(
  ctx: CanvasRenderingContext2D,
  zones: AbilityZone[],
  viewport: ViewportBounds,
  timeSec: number
): void {
  if (!zones || zones.length === 0) return;

  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const pad = z.maxRadius + 40;
    if (z.x + pad < viewport.minX || z.x - pad > viewport.maxX || z.y + pad < viewport.minY || z.y - pad > viewport.maxY) {
      continue;
    }

    const lifeRatio = Math.max(0, Math.min(1, z.duration / Math.max(0.01, z.maxDuration)));
    ctx.save();
    ctx.translate(z.x, z.y);

    if (z.type === 'frost_field') {
      // Crystalline hex Frost Field zone
      const fade = Math.min(1, lifeRatio * 3.5);
      const grad = ctx.createRadialGradient(0, 0, z.radius * 0.1, 0, 0, z.radius);
      grad.addColorStop(0, 'rgba(186, 230, 253, 0.20)');
      grad.addColorStop(0.65, 'rgba(56, 189, 248, 0.14)');
      grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.globalAlpha = fade;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
      ctx.fill();

      // Rotating frosted hexagon perimeter
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.65 * fade;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, z.radius, timeSec * 0.4, timeSec * 0.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner crystal snowflake geometry
      ctx.rotate(timeSec * 0.18);
      ctx.strokeStyle = z.accentColor;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.35 * fade;
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * z.radius * 0.72, Math.sin(a) * z.radius * 0.72);
        ctx.stroke();
      }
    } else if (z.type === 'gravity_well') {
      // Alien Gravity Well: swirling cosmic accretion spirals
      const fade = Math.min(1, lifeRatio * 3.5);
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, z.radius);
      grad.addColorStop(0, 'rgba(5, 16, 18, 0.78)');
      grad.addColorStop(0.28, 'rgba(16, 185, 129, 0.24)');
      grad.addColorStop(0.75, 'rgba(16, 185, 129, 0.08)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.globalAlpha = fade;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
      ctx.fill();

      // Inward-spiraling orbital arcs
      for (let ring = 0; ring < 3; ring++) {
        const rr = z.radius * (0.3 + ring * 0.28);
        const startA = -timeSec * (1.8 - ring * 0.35) + ring * 2.1;
        ctx.strokeStyle = ring === 0 ? z.accentColor : z.color;
        ctx.globalAlpha = (0.58 - ring * 0.14) * fade;
        ctx.lineWidth = 2 - ring * 0.35;
        ctx.beginPath();
        ctx.arc(0, 0, rr, startA, startA + Math.PI * 1.15);
        ctx.stroke();
      }

      // Singularity core ring
      ctx.strokeStyle = z.accentColor;
      ctx.globalAlpha = 0.85 * fade;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14 + Math.sin(timeSec * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (z.type === 'thunder_strike') {
      if (!z.triggered) {
        // Readable 0.52s ground telegraph closing ring
        const prog = 1 - (z.delayTimer || 0) / Math.max(0.05, z.maxDelay || 0.52);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.14)';
        ctx.beginPath();
        ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Closing timing circle so players can dodge on reaction!
        ctx.strokeStyle = '#eff6ff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(8, z.radius * (1 - prog * 0.85)), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Post-impact lightning bolt + scorched electric flash
        const flashAlpha = Math.min(1, z.duration / 0.45);
        ctx.globalAlpha = flashAlpha;
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, z.radius);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        grad.addColorStop(0.4, 'rgba(96, 165, 250, 0.45)');
        grad.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
        ctx.fill();

        // Jagged sky bolt
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -220);
        ctx.lineTo(12, -145);
        ctx.lineTo(-16, -75);
        ctx.lineTo(8, -28);
        ctx.lineTo(0, 0);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
    } else if (z.type === 'pulse_wave' || z.type === 'boss_shockwave') {
      ctx.globalAlpha = Math.max(0.08, lifeRatio);
      ctx.strokeStyle = z.color;
      ctx.lineWidth = z.type === 'boss_shockwave' ? 6 : 4;
      ctx.beginPath();
      ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = z.accentColor;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, z.radius - 10), timeSec * 4, timeSec * 4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (z.type === 'void_rift') {
      const fade = Math.min(1, lifeRatio * 2.2);
      ctx.globalAlpha = fade;
      ctx.fillStyle = 'rgba(88, 28, 135, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, z.radius * (0.7 + 0.3 * fade), 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(-timeSec * 4.5);
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, z.radius * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = z.accentColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, z.radius * 0.5, 0, Math.PI * 1.4);
      ctx.stroke();
    }

    ctx.restore();
  }
}

/**
 * Draws Ninja's autonomous Shadow Clone decoys with translucent smoke outline.
 */
export function drawShadowClones(
  ctx: CanvasRenderingContext2D,
  clones: ShadowClone[],
  viewport: ViewportBounds,
  timeSec: number
): void {
  if (!clones || clones.length === 0) return;

  for (let c = 0; c < clones.length; c++) {
    const clone = clones[c];
    if (
      clone.x < viewport.minX - 180 ||
      clone.x > viewport.maxX + 180 ||
      clone.y < viewport.minY - 180 ||
      clone.y > viewport.maxY + 180
    ) {
      continue;
    }

    const fade = Math.min(0.68, (clone.duration / clone.maxDuration) * 1.2);
    const shimmer = 0.85 + 0.15 * Math.sin(timeSec * 12 + clone.id);
    ctx.save();
    ctx.globalAlpha = fade * shimmer;

    // Render tapered ghostly dark silhouette segments
    for (let i = clone.segments.length - 1; i >= 0; i--) {
      const seg = clone.segments[i];
      const t = i / Math.max(1, clone.segments.length - 1);
      const r = Math.max(4, 13 * (1 - t * 0.7));

      ctx.fillStyle = i === 0 ? '#334155' : '#1e293b';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(seg.x, seg.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Glowing ninja visor eyes on clone head
    const head = clone.segments[0];
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(head.angle);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(3, -5, 4, 2.5);
    ctx.fillRect(3, 2.5, 4, 2.5);
    ctx.restore();

    ctx.restore();
  }
}

/**
 * Renders live per-snake signature skill auras, activation/expiration rings,
 * Dragon fire cones, Angel wing slipstreams, Vampire Blood Hunt scent lines,
 * Crystal faceted hex barriers, and Robot Overdrive cooling vents.
 */
export function drawSnakeSkillEffects(
  ctx: CanvasRenderingContext2D,
  snake: Snake,
  allSnakes: Snake[],
  headR: number,
  timeSec: number
): void {
  const head = snake.segments[0];
  if (!head) return;
  const archetype = snake.archetype || 'cyber';
  const cfg = getSnakeAbilityConfig(archetype);

  // 1. Crisp Skill Activation Pulse Ring
  if (snake.abilityStartFlash && snake.abilityStartFlash > 0) {
    const t = 1 - snake.abilityStartFlash / 0.4;
    ctx.save();
    ctx.strokeStyle = cfg.themeColor;
    ctx.globalAlpha = (1 - t) * 0.85;
    ctx.lineWidth = 3 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR + 10 + t * 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Subtle Skill Expiration Ring
  if (snake.abilityEndFlash && snake.abilityEndFlash > 0) {
    const t = 1 - snake.abilityEndFlash / 0.35;
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 238, 246, 0.5)';
    ctx.globalAlpha = (1 - t) * 0.55;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR + 28 * (1 - t * 0.4), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Growth Level-Up Golden Spine Ripple
  if (snake.levelUpPulseTimer && snake.levelUpPulseTimer > 0) {
    const prog = 1 - snake.levelUpPulseTimer / 0.72;
    const segIdx = Math.min(snake.segments.length - 1, Math.floor(prog * snake.segments.length));
    const seg = snake.segments[segIdx];
    if (seg) {
      ctx.save();
      ctx.strokeStyle = '#E8A32A';
      ctx.globalAlpha = (1 - prog) * 0.85;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(seg.x, seg.y, headR * 1.15 + prog * 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Robot Cooling Vent steam halo after Overdrive
  if (snake.isOverheated && snake.overheatTimer && snake.overheatTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR + 10, timeSec * 2, timeSec * 2 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Status Effect Visual Feedback (Frozen / EMP / Stunned / Chrono-Slowed)
  if (snake.stunTimer && snake.stunTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const a = timeSec * 9 + (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(head.x + Math.cos(a) * (headR + 8), head.y + Math.sin(a) * (headR + 8), 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (snake.freezeTimer && snake.freezeTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Active Signature Ability Bespoke Animations
  if ((snake.abilityActiveTimer || 0) <= 0) return;

  ctx.save();
  if (archetype === 'angel') {
    // Swept golden angelic glide wings + forward slipstream chevron
    ctx.translate(head.x, head.y);
    ctx.rotate(head.angle);
    ctx.strokeStyle = '#fef08a';
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.lineWidth = 2.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(4, side * 8);
      ctx.quadraticCurveTo(-18, side * 44, -42, side * 34);
      ctx.quadraticCurveTo(-24, side * 20, -10, side * 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Forward aerodynamic slipstream arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(6, 0, headR + 10, -0.75, 0.75);
    ctx.stroke();
  } else if (archetype === 'devil') {
    // Infernal Rage jagged crimson flame aura
    const rot = timeSec * 3.8;
    ctx.strokeStyle = '#ef4444';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR + 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let s = 0; s < 6; s++) {
      const a = rot + (s * Math.PI) / 3;
      const sx = head.x + Math.cos(a) * (headR + 22);
      const sy = head.y + Math.sin(a) * (headR + 22);
      ctx.fillStyle = s % 2 === 0 ? '#f97316' : '#ef4444';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (archetype === 'robot') {
    // Robot Overdrive twin cyan thruster arcs + magnetic suction ring
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR + 18, timeSec * 5, timeSec * 5 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (archetype === 'dragon') {
    // Sweeping emerald-gold Dragon Breath cone
    const range = cfg.params.range;
    const halfCone = (cfg.params.radius * Math.PI) / 180;
    ctx.translate(head.x, head.y);
    ctx.rotate(head.angle);
    const grad = ctx.createRadialGradient(12, 0, 6, 12, 0, range);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    grad.addColorStop(0.45, 'rgba(16, 185, 129, 0.34)');
    grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.arc(12, 0, range, -halfCone, halfCone);
    ctx.closePath();
    ctx.fill();
  } else if (archetype === 'chrono') {
    // Golden Clockwork Time Warp dome
    const r = cfg.params.radius;
    ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating dial ticks
    ctx.translate(head.x, head.y);
    ctx.rotate(timeSec * 0.9);
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
    ctx.lineWidth = 1.6;
    for (let t = 0; t < 12; t++) {
      const a = (t * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 10), Math.sin(a) * (r - 10));
      ctx.lineTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4));
      ctx.stroke();
    }
  } else if (archetype === 'crystal' && (snake.crystalShieldCharges || 0) > 0) {
    // Faceted Hexagonal Prismatic Barrier
    const r = headR + 18;
    const rot = timeSec * 1.4;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = rot + (k * Math.PI) / 3;
      const px = head.x + Math.cos(a) * r;
      const py = head.y + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (archetype === 'vampire') {
    // Crimson Blood Hunt directional scent tether to prey
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR + 16, 0, Math.PI * 2);
    ctx.stroke();

    if (snake.bloodHuntTargetId) {
      const prey = allSnakes.find((s) => s.id === snake.bloodHuntTargetId && !s.isDead);
      if (prey && prey.segments[0]) {
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        ctx.lineTo(prey.segments[0].x, prey.segments[0].y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Prey crimson marker ring
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(prey.segments[0].x, prey.segments[0].y, 24 + Math.sin(timeSec * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (archetype === 'phoenix') {
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR + 18 + Math.sin(timeSec * 10) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
