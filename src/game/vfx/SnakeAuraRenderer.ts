import type { Snake } from '../../types';
import type { VfxQuality } from '../../utils/settings';
import { getSnakeVfxProfile, SnakeVfxProfile } from './snakeVfxProfiles';

/**
 * 16-Archetype Bespoke Elemental Aura Renderer.
 *
 * Every snake renders a distinct visual aura grammar (never the same generic glow):
 * - Restrained during calm movement so the sculpted 3D snake model stays crisp & readable.
 * - Intensifies organically when boosting or channeling a signature ability.
 * - Strictly split into BEHIND-body and ABOVE-body layers (zero body obstruction).
 * - Scales smoothly by VFX quality tier (LOW / MEDIUM / HIGH) and camera distance.
 * - Zero ctx.shadowBlur usage for steady 120–144 FPS on mobile devices.
 */

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return `rgba(255,255,255,${alpha.toFixed(3)})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

/** Snap coordinate to crisp 2px pixel-art accents where intentional. */
function snapPx(v: number, grid = 2): number {
  return Math.round(v / grid) * grid;
}

export class SnakeAuraRenderer {
  /**
   * Layer: BEHIND THE SNAKE (drawn directly underneath the 3D snake model).
   * Establishes each character's elemental presence, directional energy flow,
   * and restrained boost aura without obscuring the snake's armor or nearby orbs.
   */
  public drawAuraBehind(
    ctx: CanvasRenderingContext2D,
    snake: Snake,
    baseRadius: number,
    timeSec: number,
    quality: VfxQuality,
    distFactor = 1,
    bodyAlpha = 1
  ): void {
    if (snake.isDead || snake.segments.length < 2) return;
    if (distFactor < 0.15) return;

    const profile = getSnakeVfxProfile(snake.archetype);
    const head = snake.segments[0];
    const seed = (snake.id.charCodeAt(0) || 7) * 0.73 + (snake.id.charCodeAt(1) || 3) * 0.31;

    const isBoosting = !!snake.isBoosting;
    const isSkillActive = (snake.abilityActiveTimer || 0) > 0;
    const boostMult = isBoosting ? 1.38 : 1.0;
    const skillMult = isSkillActive ? 1.32 : 1.0;
    const qualMult = quality === 'high' ? 1.0 : quality === 'medium' ? 0.72 : 0.42;

    const baseAlpha =
      profile.opacity *
      Math.min(1.45, boostMult * skillMult) *
      qualMult *
      distFactor *
      bodyAlpha;
    if (baseAlpha < 0.03) return;

    const pulse = 0.88 + 0.12 * Math.sin(timeSec * profile.pulseSpeed + seed);
    const auraR = baseRadius * profile.auraRadius * (isBoosting ? 1.12 : 1.0) * pulse;

    ctx.save();

    // 1. Restrained Head Ground Presence (customized radial falloff per archetype)
    const headGrad = ctx.createRadialGradient(head.x, head.y, baseRadius * 0.28, head.x, head.y, auraR * 1.35);
    if (profile.auraStyle === 'void_singularity' || profile.auraStyle === 'ninja_shadow') {
      headGrad.addColorStop(0, hexToRgba(profile.accentColor, baseAlpha * 0.95));
      headGrad.addColorStop(0.58, hexToRgba(profile.primaryColor, baseAlpha * 0.45));
      headGrad.addColorStop(1, hexToRgba(profile.primaryColor, 0));
    } else {
      headGrad.addColorStop(0, hexToRgba(profile.primaryColor, baseAlpha * 0.65));
      headGrad.addColorStop(0.55, hexToRgba(profile.secondaryColor, baseAlpha * 0.28));
      headGrad.addColorStop(1, hexToRgba(profile.secondaryColor, 0));
    }
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(head.x, head.y, auraR * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // On LOW quality, stop after restrained head presence + subtle boost ring
    if (quality === 'low') {
      if (isBoosting) {
        ctx.strokeStyle = hexToRgba(profile.primaryColor, baseAlpha * 0.7);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(head.x, head.y, auraR * 1.05, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 2. Archetype-Unique Behind-Body Elemental Geometry
    this.drawBehindArchetypeGeometry(
      ctx,
      snake,
      profile,
      baseRadius,
      auraR,
      timeSec,
      seed,
      baseAlpha,
      isBoosting,
      quality
    );

    // 3. Directional Spine Energy Flow (boost & HIGH/MEDIUM quality)
    const segs = snake.segments;
    const maxFlowNodes = quality === 'high' ? (isBoosting ? 10 : 6) : isBoosting ? 6 : 3;
    const segStep = Math.max(2, Math.floor(segs.length / (maxFlowNodes + 1)));
    const flowPhase = timeSec * profile.energyFlow;

    for (let k = 1; k <= maxFlowNodes; k++) {
      const idx = Math.min(segs.length - 1, k * segStep);
      const seg = segs[idx];
      const wave = 0.5 + 0.5 * Math.sin(flowPhase * 2.2 - k * 0.9 + seed);
      const nodeR = Math.max(4, baseRadius * (0.85 - (idx / segs.length) * 0.45) * (0.95 + wave * 0.25));
      const nodeAlpha = baseAlpha * (0.35 + wave * 0.35) * (1 - (idx / segs.length) * 0.45);
      if (nodeAlpha < 0.04) continue;

      ctx.fillStyle = hexToRgba(k % 2 === 0 ? profile.primaryColor : profile.secondaryColor, nodeAlpha);
      ctx.beginPath();
      ctx.arc(seg.x, seg.y, nodeR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBehindArchetypeGeometry(
    ctx: CanvasRenderingContext2D,
    snake: Snake,
    profile: SnakeVfxProfile,
    baseRadius: number,
    auraR: number,
    timeSec: number,
    seed: number,
    alpha: number,
    isBoosting: boolean,
    quality: VfxQuality
  ): void {
    const head = snake.segments[0];
    const angle = head.angle || snake.angle;

    ctx.save();
    ctx.translate(head.x, head.y);

    switch (profile.auraStyle) {
      case 'celestial_halo': {
        // Soft pearl-gold double halo rings + subtle radiant wing-arc rays behind shoulders
        ctx.rotate(angle);
        ctx.strokeStyle = hexToRgba(profile.secondaryColor, alpha * 0.85);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, auraR * 1.08, 0, Math.PI * 2);
        ctx.stroke();

        // Twin stylized light-wing sweeps behind head
        const wingSweep = auraR * (isBoosting ? 1.55 : 1.32);
        ctx.strokeStyle = hexToRgba('#FFFDF5', alpha * 0.72);
        ctx.lineWidth = 1.8;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(-baseRadius * 0.2, side * baseRadius * 0.7);
          ctx.quadraticCurveTo(
            -baseRadius * 0.9,
            side * wingSweep,
            -baseRadius * 1.9,
            side * (wingSweep * 0.76 + Math.sin(timeSec * 4 + seed) * 3)
          );
          ctx.stroke();
        }
        break;
      }

      case 'infernal_embers': {
        // Jagged rotating hellfire crown ring + scorched dark rim
        ctx.rotate(timeSec * 0.9 + seed);
        const spikes = 8;
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.9);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= spikes * 2; i++) {
          const a = (i * Math.PI) / spikes;
          const r = i % 2 === 0 ? auraR * 1.24 : auraR * 0.94;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        break;
      }

      case 'void_singularity': {
        // Dark lensing ring + counter-rotating inward gravity arcs
        ctx.strokeStyle = hexToRgba('#05030B', Math.min(0.85, alpha * 1.4));
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, auraR * 1.02, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(-timeSec * 1.8 + seed);
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.92);
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          const a0 = (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(0, 0, auraR * 1.18, a0, a0 + 0.95);
          ctx.stroke();
        }
        break;
      }

      case 'mecha_scan': {
        // Crisp rotating octagonal cyber-reticle & corner telemetry brackets
        ctx.rotate(timeSec * 0.65 + seed);
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.8);
        ctx.lineWidth = 1.3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, auraR * 1.12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // 4 crisp metallic ticks
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * auraR * 0.96, Math.sin(a) * auraR * 0.96);
          ctx.lineTo(Math.cos(a) * auraR * 1.24, Math.sin(a) * auraR * 1.24);
          ctx.stroke();
        }
        break;
      }

      case 'draconic_heat': {
        // Layered amber-crimson heat wave crests behind head
        ctx.rotate(angle);
        for (let ring = 0; ring < 2; ring++) {
          const phase = (timeSec * 1.6 + ring * 0.5 + seed) % 1;
          const r = auraR * (0.9 + phase * 0.42);
          ctx.strokeStyle = hexToRgba(ring === 0 ? profile.primaryColor : profile.accentColor, alpha * (1 - phase) * 0.88);
          ctx.lineWidth = 2 - phase;
          ctx.beginPath();
          ctx.arc(0, 0, r, -Math.PI * 0.72, Math.PI * 0.72);
          ctx.stroke();
        }
        break;
      }

      case 'cyber_glitch': {
        // Dual-tone cyan/magenta segmented pixel data ring with occasional horizontal glitch tick
        const jitter = Math.sin(timeSec * 22 + seed) > 0.82 ? 3 : 0;
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.85);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 5, 9, 4]);
        ctx.beginPath();
        ctx.arc(jitter, 0, auraR * 1.12, timeSec * 1.4, timeSec * 1.4 + Math.PI * 1.65);
        ctx.stroke();

        ctx.strokeStyle = hexToRgba(profile.accentColor, alpha * 0.65);
        ctx.beginPath();
        ctx.arc(-jitter, 0, auraR * 1.18, -timeSec * 1.2, -timeSec * 1.2 + Math.PI * 0.8);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
      }

      case 'phoenix_plumes': {
        // Fiery solar ring + sweeping feather-flame tail crests
        ctx.rotate(angle);
        const r = auraR * 1.15;
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.9);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        // Radiant flame plumes curling rearward
        ctx.strokeStyle = hexToRgba(profile.accentColor, alpha * 0.78);
        ctx.lineWidth = 1.6;
        for (const s of [-1, 1]) {
          const flutter = Math.sin(timeSec * 7 + s + seed) * 3.5;
          ctx.beginPath();
          ctx.moveTo(0, s * baseRadius * 0.85);
          ctx.quadraticCurveTo(-baseRadius * 1.1, s * (auraR * 1.38 + flutter), -baseRadius * 2.1, s * (auraR * 0.65));
          ctx.stroke();
        }
        break;
      }

      case 'frost_rime': {
        // Crisp hexagonal crystalline frost mandala
        ctx.rotate(timeSec * 0.55 + seed);
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.85);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * auraR * 1.18;
          const py = Math.sin(a) * auraR * 1.18;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        if (quality === 'high') {
          ctx.strokeStyle = hexToRgba('#FFFFFF', alpha * 0.6);
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * auraR * 0.88, Math.sin(a) * auraR * 0.88);
            ctx.lineTo(Math.cos(a) * auraR * 1.3, Math.sin(a) * auraR * 1.3);
            ctx.stroke();
          }
        }
        break;
      }

      case 'venom_miasma': {
        // Organic pulsing toxic bubbles hugging the head perimeter
        const count = quality === 'high' ? 6 : 4;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + timeSec * 0.85 + seed;
          const bob = Math.sin(timeSec * 3.2 + i * 1.7) * 3;
          const bx = Math.cos(a) * (auraR * 1.04 + bob);
          const by = Math.sin(a) * (auraR * 1.04 + bob);
          const br = 2.6 + (i % 3) * 1.1;
          ctx.fillStyle = hexToRgba(i % 2 === 0 ? profile.primaryColor : profile.secondaryColor, alpha * 0.72);
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'storm_arcs': {
        // Crackling ionized ring with jagged pixel-stepped micro-arcs
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.88);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const pts = 12;
        for (let i = 0; i <= pts; i++) {
          const a = (i / pts) * Math.PI * 2 + timeSec * 2.4;
          const jag = ((Math.sin(i * 7.3 + Math.floor(timeSec * 14) + seed) + 1) * 0.5) * 6;
          const r = auraR * 1.02 + jag;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        break;
      }

      case 'phantom_wisp': {
        // Ghostly double trailing spectral contour echoing behind the head
        ctx.rotate(angle);
        for (let g = 1; g <= 2; g++) {
          const shift = -g * (isBoosting ? 12 : 8);
          ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * (0.72 - g * 0.24));
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(shift, 0, auraR * 0.96, auraR * 0.78, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }

      case 'vampire_mist': {
        // Dark crimson pulse ring with twin sweeping shadow arcs
        ctx.rotate(angle);
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.86);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, auraR * 1.08, -Math.PI * 0.85, Math.PI * 0.85);
        ctx.stroke();

        ctx.strokeStyle = hexToRgba(profile.secondaryColor, alpha * 0.95);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-4, 0, auraR * 1.22, Math.PI * 0.62, Math.PI * 1.38);
        ctx.stroke();
        break;
      }

      case 'chrono_ticks': {
        // Rotating golden-cyan astrolabe dial with 12 crisp clockwork ticks
        ctx.rotate(timeSec * 0.42 + seed);
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.82);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, auraR * 1.14, 0, Math.PI * 2);
        ctx.stroke();

        const ticks = quality === 'high' ? 12 : 6;
        for (let i = 0; i < ticks; i++) {
          const a = (i / ticks) * Math.PI * 2;
          const major = i % 3 === 0;
          ctx.strokeStyle = hexToRgba(major ? profile.primaryColor : profile.secondaryColor, alpha * 0.9);
          ctx.lineWidth = major ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * auraR * (major ? 0.94 : 1.02), Math.sin(a) * auraR * (major ? 0.94 : 1.02));
          ctx.lineTo(Math.cos(a) * auraR * 1.18, Math.sin(a) * auraR * 1.18);
          ctx.stroke();
        }
        break;
      }

      case 'ninja_shadow': {
        // Subtle directional slipstream kunai-V wake behind head (restrained crimson glint)
        ctx.rotate(angle);
        ctx.strokeStyle = hexToRgba(profile.primaryColor, alpha * 0.85);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-baseRadius * 0.1, -auraR * 0.88);
        ctx.lineTo(-auraR * 1.65, -auraR * 0.36);
        ctx.moveTo(-baseRadius * 0.1, auraR * 0.88);
        ctx.lineTo(-auraR * 1.65, auraR * 0.36);
        ctx.stroke();

        if (isBoosting) {
          ctx.strokeStyle = hexToRgba(profile.accentColor, alpha * 0.9);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(baseRadius * 0.3, -auraR * 0.72);
          ctx.lineTo(-auraR * 1.25, -auraR * 0.25);
          ctx.moveTo(baseRadius * 0.3, auraR * 0.72);
          ctx.lineTo(-auraR * 1.25, auraR * 0.25);
          ctx.stroke();
        }
        break;
      }

      case 'crystal_prism': {
        // Rotating prismatic diamond lattice catching cyan/pink/violet light
        ctx.rotate(timeSec * 0.7 + seed);
        const verts = 4;
        for (let layer = 0; layer < 2; layer++) {
          ctx.rotate(Math.PI / 4);
          ctx.strokeStyle = hexToRgba(layer === 0 ? profile.primaryColor : profile.secondaryColor, alpha * 0.82);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          for (let i = 0; i < verts; i++) {
            const a = (i * Math.PI * 2) / verts;
            const r = auraR * (layer === 0 ? 1.22 : 1.06);
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        break;
      }

      case 'alien_spores': {
        // Organic pulsing bio-membrane ring + orbiting bioluminescent spore nodes
        const pts = 16;
        ctx.strokeStyle = hexToRgba(profile.secondaryColor, alpha * 0.8);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i <= pts; i++) {
          const a = (i / pts) * Math.PI * 2;
          const wobble = Math.sin(a * 3 + timeSec * 3.2 + seed) * 3.5;
          const r = auraR * 1.1 + wobble;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        break;
      }
    }

    ctx.restore();
  }

  /**
   * Layer: ABOVE THE SNAKE (crisp minimal pixel-art orbital motes & signature glints).
   * Always tiny, deliberate, and restrained so the snake's 3D silhouette shines through.
   */
  public drawAuraAbove(
    ctx: CanvasRenderingContext2D,
    snake: Snake,
    baseRadius: number,
    timeSec: number,
    quality: VfxQuality,
    distFactor = 1,
    bodyAlpha = 1
  ): void {
    if (quality === 'low' || snake.isDead || snake.segments.length < 2) return;
    if (distFactor < 0.25) return;

    const profile = getSnakeVfxProfile(snake.archetype);
    const head = snake.segments[0];
    const seed = (snake.id.charCodeAt(0) || 11) * 1.17;
    const isBoosting = !!snake.isBoosting;
    const orbCount = quality === 'high' ? (isBoosting ? 4 : 3) : 2;
    const auraR = baseRadius * profile.auraRadius * 1.06;
    const alpha = Math.min(0.88, (profile.opacity + (isBoosting ? 0.24 : 0.1)) * distFactor * bodyAlpha);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < orbCount; i++) {
      const orbitSpeed = profile.energyFlow * 0.85 + (i % 2 === 0 ? 0.4 : -0.35);
      const a = timeSec * orbitSpeed + (i * Math.PI * 2) / orbCount + seed;
      const rMod = auraR * (0.94 + 0.16 * Math.sin(timeSec * 3.1 + i * 2.1));
      const wx = snapPx(head.x + Math.cos(a) * rMod, 2);
      const wy = snapPx(head.y + Math.sin(a) * rMod, 2);
      const sz = Math.max(2, Math.round(profile.particleSize * (isBoosting ? 1.15 : 0.92)));
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 6.5 + i * 2.7 + seed);

      ctx.globalAlpha = alpha * twinkle;
      const col = i === 0 ? profile.primaryColor : i % 2 === 1 ? profile.secondaryColor : profile.accentColor;

      if (profile.auraStyle === 'cyber_glitch' || profile.auraStyle === 'mecha_scan') {
        // Crisp horizontal pixel scan-bar
        ctx.fillStyle = col;
        ctx.fillRect(wx - sz, wy - 1, sz * 2 + 2, 2);
        if (i === 0 && profile.auraStyle === 'cyber_glitch') {
          ctx.fillStyle = profile.accentColor;
          ctx.fillRect(wx - sz + 2, wy + 1, sz * 1.5, 2);
        }
      } else if (profile.auraStyle === 'frost_rime' || profile.auraStyle === 'crystal_prism' || profile.auraStyle === 'celestial_halo') {
        // Crisp 1-pixel pixel-art cross glint!
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(wx - 1, wy - 1, 2, 2);
        ctx.fillStyle = col;
        ctx.fillRect(wx - sz, wy - 1, sz * 2, 2);
        ctx.fillRect(wx - 1, wy - sz, 2, sz * 2);
      } else {
        // Crisp 2-tone pixel-art mote (colored rim + bright center pixel)
        ctx.fillStyle = col;
        ctx.fillRect(wx - sz / 2, wy - sz / 2, sz, sz);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(wx - 1, wy - 1, 2, 2);
      }
    }

    ctx.restore();
  }
}
