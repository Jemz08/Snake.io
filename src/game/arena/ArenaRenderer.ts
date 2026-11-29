import { ArenaThemeId, MapObstacle } from '../../types';
import { ArenaThemeDef, getArenaTheme } from './arenaThemes';
import { ArenaProp, ArenaWorldData } from './ArenaEnvironment';

interface ViewportBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * High-Performance Atmospheric Arena Renderer (Zero gridlines, zero per-frame noise).
 * Pre-bakes a seamless 512x512 textured ground tile once per theme and draws
 * frustum-culled terrain basins, stone sanctum rings, weathered rocks, shimmering
 * crystals, swaying flora, carved monolith obstacles, and subtle ambient motes.
 */
export class ArenaRenderer {
  private tileCache = new Map<ArenaThemeId, CanvasPattern | null>();

  private getGroundPattern(ctx: CanvasRenderingContext2D, theme: ArenaThemeDef): CanvasPattern | null {
    if (this.tileCache.has(theme.id)) {
      return this.tileCache.get(theme.id) || null;
    }

    if (typeof document === 'undefined') return null;

    const size = 512;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const g = off.getContext('2d');
    if (!g) return null;

    // 1. Matte dark terrain base
    g.fillStyle = theme.groundBase;
    g.fillRect(0, 0, size, size);

    // Deterministic seamless noise helper
    let seed = 1337 + theme.id.length * 91;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // 2. Soft organic mottled earth/stone clouds (wrapped at tile edges for zero seams)
    for (let i = 0; i < 42; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 34 + rand() * 72;
      const col = i % 2 === 0 ? theme.groundGrainLight : theme.groundGrainDark;

      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const px = cx + ox;
          const py = cy + oy;
          if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue;
          const grad = g.createRadialGradient(px, py, 0, px, py, r);
          grad.addColorStop(0, col);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = grad;
          g.beginPath();
          g.arc(px, py, r, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // 3. Subtle weathered stone flagstone fissures (organic irregular strokes, NOT a math grid)
    g.strokeStyle = theme.groundCrevice;
    g.lineWidth = 1.1;
    g.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      let x = rand() * size;
      let y = rand() * size;
      let ang = rand() * Math.PI * 2;
      g.beginPath();
      g.moveTo(x, y);
      const segs = 3 + Math.floor(rand() * 3);
      for (let s = 0; s < segs; s++) {
        ang += (rand() - 0.5) * 0.7;
        const len = 18 + rand() * 30;
        x += Math.cos(ang) * len;
        y += Math.sin(ang) * len;
        g.lineTo(x, y);
      }
      g.stroke();
    }

    // 4. Fine mineral grit / pebbles for tactile surface resolution
    for (let i = 0; i < 180; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const pr = 0.8 + rand() * 1.8;
      g.fillStyle = i % 3 === 0 ? theme.groundGrainLight : theme.groundGrainDark;
      g.beginPath();
      g.arc(px, py, pr, 0, Math.PI * 2);
      g.fill();
    }

    const pattern = ctx.createPattern(off, 'repeat');
    this.tileCache.set(theme.id, pattern);
    return pattern;
  }

  /**
   * Draw layered ground floor, subtle terrain patches, landmark stone rings,
   * environmental props, and carved arena perimeter boundary.
   */
  public drawEnvironment(
    ctx: CanvasRenderingContext2D,
    world: ArenaWorldData,
    viewport: ViewportBounds,
    cameraX: number,
    cameraY: number,
    viewWidth: number,
    viewHeight: number,
    timeSec: number
  ): void {
    const theme = getArenaTheme(world.themeId);
    const { worldSize } = world;
    const { minX, maxX, minY, maxY } = viewport;

    // 1. Deep void outside world bounds
    ctx.fillStyle = theme.abyssColor;
    ctx.fillRect(minX - 240, minY - 240, maxX - minX + 480, maxY - minY + 480);

    // 2. Textured organic arena ground surface (pre-baked seamless 512x512 tile)
    const pat = this.getGroundPattern(ctx, theme);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, worldSize, worldSize);
    ctx.clip();

    ctx.fillStyle = pat || theme.groundBase;
    const drawX = Math.max(0, Math.floor(minX - 64));
    const drawY = Math.max(0, Math.floor(minY - 64));
    const drawW = Math.min(worldSize, Math.ceil(maxX + 64)) - drawX;
    const drawH = Math.min(worldSize, Math.ceil(maxY + 64)) - drawY;
    if (drawW > 0 && drawH > 0) {
      ctx.fillRect(drawX, drawY, drawW, drawH);
    }

    // 3. Organic terrain variation basins (moss beds, basalt plateaus, sunken slate)
    for (let i = 0; i < world.terrainPatches.length; i++) {
      const p = world.terrainPatches[i];
      const pad = Math.max(p.rx, p.ry) + 30;
      if (p.x + pad < minX || p.x - pad > maxX || p.y + pad < minY || p.y - pad > maxY) {
        continue;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = theme.terrainPatches[p.colorIndex];
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Landmark Carved Sanctum Rings (intuitive arena navigation without gridlines)
    for (let i = 0; i < world.sanctumRings.length; i++) {
      const ring = world.sanctumRings[i];
      if (
        ring.x + ring.radius < minX ||
        ring.x - ring.radius > maxX ||
        ring.y + ring.radius < minY ||
        ring.y - ring.radius > maxY
      ) {
        continue;
      }

      ctx.save();
      ctx.translate(ring.x, ring.y);

      // Recessed stone ring base
      ctx.strokeStyle = theme.sanctumStone;
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle architectural rim & inner compass ring
      ctx.strokeStyle = theme.sanctumTrim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius + 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, ring.innerRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Carved stone radial segments
      for (let s = 0; s < ring.spokes; s++) {
        const a = (s / ring.spokes) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (ring.innerRadius + 8), Math.sin(a) * (ring.innerRadius + 8));
        ctx.lineTo(Math.cos(a) * (ring.radius - 14), Math.sin(a) * (ring.radius - 14));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Frustum-Culled Environmental Props (Rocks, Ruin Slabs, Swaying Flora, Shimmering Crystals)
    for (let i = 0; i < world.props.length; i++) {
      const prop = world.props[i];
      const br = prop.boundingRadius + 24;
      if (prop.x + br < minX || prop.x - br > maxX || prop.y + br < minY || prop.y - br > maxY) {
        continue;
      }
      this.drawProp(ctx, prop, theme, timeSec);
    }

    ctx.restore();

    // 6. Carved Atmospheric Perimeter Boundary
    this.drawBoundary(ctx, worldSize, theme, cameraX, cameraY, timeSec);

    // 7. Subtle Parallax Ambient Motes (Fireflies / Starlight Dust / Snow / Embers)
    this.drawAmbientMotes(ctx, world, theme, cameraX, cameraY, viewWidth, viewHeight, timeSec);
  }

  private drawProp(
    ctx: CanvasRenderingContext2D,
    prop: ArenaProp,
    theme: ArenaThemeDef,
    timeSec: number
  ): void {
    ctx.save();
    ctx.translate(prop.x, prop.y);
    ctx.rotate(prop.rotation);
    ctx.scale(prop.scale, prop.scale);

    if (prop.kind === 'ruin_slab') {
      // Recessed weathered stone flagstone with chamfered corners
      const w = prop.variant === 0 ? 54 : prop.variant === 1 ? 42 : 64;
      const h = prop.variant === 0 ? 34 : prop.variant === 1 ? 42 : 28;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);

      ctx.fillStyle = theme.rockBase;
      ctx.strokeStyle = theme.sanctumTrim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 6, -h / 2);
      ctx.lineTo(w / 2 - 6, -h / 2);
      ctx.lineTo(w / 2, -h / 2 + 6);
      ctx.lineTo(w / 2, h / 2 - 6);
      ctx.lineTo(w / 2 - 6, h / 2);
      ctx.lineTo(-w / 2 + 6, h / 2);
      ctx.lineTo(-w / 2, h / 2 - 6);
      ctx.lineTo(-w / 2, -h / 2 + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle hairline crack
      ctx.strokeStyle = theme.groundGrainDark;
      ctx.beginPath();
      ctx.moveTo(-w * 0.25, -h * 0.5);
      ctx.lineTo(0, -h * 0.05);
      ctx.lineTo(w * 0.2, h * 0.35);
      ctx.stroke();
    } else if (prop.kind === 'rock_cluster') {
      // Layered low-profile faceted boulders (read as terrain relief, never solid wall)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.beginPath();
      ctx.ellipse(4, 6, 23, 17, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Main rock body
      ctx.fillStyle = theme.rockBase;
      ctx.beginPath();
      ctx.moveTo(-18, -4);
      ctx.lineTo(-8, -16);
      ctx.lineTo(10, -14);
      ctx.lineTo(20, -2);
      ctx.lineTo(14, 13);
      ctx.lineTo(-9, 14);
      ctx.closePath();
      ctx.fill();

      // Upper lit bevel facet
      ctx.fillStyle = theme.rockMid;
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.lineTo(-6, -13);
      ctx.lineTo(9, -11);
      ctx.lineTo(12, 1);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();

      // Subtle rim highlight
      ctx.fillStyle = theme.rockHighlight;
      ctx.beginPath();
      ctx.moveTo(-7, -11);
      ctx.lineTo(6, -10);
      ctx.lineTo(2, -4);
      ctx.lineTo(-9, -5);
      ctx.closePath();
      ctx.fill();

      // Companion pebble
      if (prop.variant !== 1) {
        ctx.fillStyle = theme.rockMid;
        ctx.beginPath();
        ctx.arc(20, 11, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop.kind === 'crystal_cluster') {
      // Luminous low-profile faceted crystal shards with restrained rhythmic glint
      const shimmer = 0.62 + 0.38 * Math.sin(timeSec * 1.9 + prop.phase);

      // Soft ambient ground tint beneath crystal (no heavy shadowBlur)
      ctx.fillStyle = theme.crystalEdge;
      ctx.globalAlpha = 0.14 * shimmer;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      const shards = [
        { ang: -0.45, len: 20, w: 6.5 },
        { ang: 0.25, len: 16, w: 5.5 },
        { ang: 2.2, len: 13, w: 5 },
      ];
      for (const sh of shards) {
        ctx.save();
        ctx.rotate(sh.ang);
        ctx.fillStyle = theme.crystalEdge;
        ctx.beginPath();
        ctx.moveTo(0, -sh.w);
        ctx.lineTo(sh.len, 0);
        ctx.lineTo(0, sh.w);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = theme.crystalCore;
        ctx.globalAlpha = 0.55 + 0.25 * shimmer;
        ctx.beginPath();
        ctx.moveTo(0, -sh.w * 0.72);
        ctx.lineTo(sh.len * 0.92, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = theme.crystalSpec;
        ctx.globalAlpha = 0.45 * shimmer;
        ctx.beginPath();
        ctx.moveTo(2, -sh.w * 0.3);
        ctx.lineTo(sh.len * 0.65, -sh.w * 0.08);
        ctx.lineTo(3, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (prop.kind === 'flora_tuft') {
      // Gently swaying ferns / tendrils / ice reeds / vines
      const sway = Math.sin(timeSec * 1.45 + prop.phase) * 0.13;
      const frondCount = prop.variant === 0 ? 5 : 4;
      for (let f = 0; f < frondCount; f++) {
        const baseA = (f / frondCount) * Math.PI * 2 + sway;
        const len = 16 + (f % 2) * 5;
        ctx.save();
        ctx.rotate(baseA);
        ctx.fillStyle = theme.floraBase;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.55, -5.5, len, 0);
        ctx.quadraticCurveTo(len * 0.55, 5.5, 0, 0);
        ctx.fill();

        ctx.fillStyle = theme.floraTip;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.arc(len * 0.82, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Center rosette
      ctx.fillStyle = theme.rockBase;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBoundary(
    ctx: CanvasRenderingContext2D,
    worldSize: number,
    theme: ArenaThemeDef,
    cameraX: number,
    cameraY: number,
    timeSec: number
  ): void {
    ctx.save();

    // Outer architectural stone rampart band
    ctx.strokeStyle = theme.boundaryWall;
    ctx.lineWidth = 28;
    ctx.strokeRect(-14, -14, worldSize + 28, worldSize + 28);

    // Subtle luminous arena border line (brightens gently when player nears edge)
    const edgeDist = Math.min(cameraX, worldSize - cameraX, cameraY, worldSize - cameraY);
    const proximityBoost = edgeDist < 420 ? (1 - edgeDist / 420) * 0.45 : 0;
    const pulse = 0.55 + 0.12 * Math.sin(timeSec * 2.4) + proximityBoost;

    ctx.strokeStyle = theme.boundaryRim;
    ctx.globalAlpha = Math.min(0.95, pulse);
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, worldSize - 3, worldSize - 3);

    // Subtle inner bevel frame
    ctx.strokeStyle = theme.sanctumTrim;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 18, worldSize - 36, worldSize - 36);

    ctx.restore();
  }

  private drawAmbientMotes(
    ctx: CanvasRenderingContext2D,
    world: ArenaWorldData,
    theme: ArenaThemeDef,
    cameraX: number,
    cameraY: number,
    viewWidth: number,
    viewHeight: number,
    timeSec: number
  ): void {
    const spanW = viewWidth + 160;
    const spanH = viewHeight + 160;
    const left = cameraX - spanW / 2;
    const top = cameraY - spanH / 2;

    ctx.save();
    for (let i = 0; i < world.motes.length; i++) {
      const m = world.motes[i];
      const rawX = (m.x * spanW + timeSec * m.vx - cameraX * (m.parallax - 1)) % spanW;
      const rawY = (m.y * spanH + timeSec * m.vy - cameraY * (m.parallax - 1)) % spanH;
      const wx = left + (rawX < 0 ? rawX + spanW : rawX);
      const wy = top + (rawY < 0 ? rawY + spanH : rawY);

      if (wx < 20 || wx > world.worldSize - 20 || wy < 20 || wy > world.worldSize - 20) continue;

      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * 1.8 + m.phase));
      ctx.globalAlpha = twinkle * 0.72;
      ctx.fillStyle = theme.moteColors[m.colorIndex];
      ctx.beginPath();
      ctx.arc(wx, wy, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draw sculpted themed Arena Obstacles (Monoliths, Runic Pillars, Carved Stone Barriers)
   * matching the active biome with crisp, readable collision bounds.
   */
  public drawObstacles(
    ctx: CanvasRenderingContext2D,
    obstacles: MapObstacle[],
    themeId: ArenaThemeId,
    viewport: ViewportBounds,
    timeSec: number
  ): void {
    const theme = getArenaTheme(themeId);
    const { minX, maxX, minY, maxY } = viewport;

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.x < minX - 180 || obs.x > maxX + 180 || obs.y < minY - 180 || obs.y > maxY + 180) {
        continue;
      }

      ctx.save();
      ctx.translate(obs.x, obs.y);
      if (obs.rotation) ctx.rotate(obs.rotation);
      const pulse = obs.hitPulse || 0;

      if (obs.shape === 'circle' && obs.radius) {
        const r = obs.radius;

        // Grounded directional drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.beginPath();
        ctx.arc(6, 9, r + 2, 0, Math.PI * 2);
        ctx.fill();

        // Outer carved stone octagon / cylinder base
        ctx.fillStyle = theme.obstacleBody;
        ctx.strokeStyle = pulse > 0.1 ? '#FFFFFF' : theme.obstacleRune;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Stepped inner monolith cap (3D top-down relief)
        ctx.fillStyle = theme.obstacleCap;
        ctx.beginPath();
        ctx.arc(-2, -2, r * 0.76, 0, Math.PI * 2);
        ctx.fill();

        // Subtle rim highlight
        ctx.strokeStyle = theme.rockHighlight;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(-2, -2, r * 0.76, -Math.PI * 0.85, Math.PI * 0.15);
        ctx.stroke();

        // Runic center sigil (quiet steady glow on pillars, carved crest on monoliths)
        if (obs.type === 'runic_pillar') {
          const breathe = 0.55 + 0.35 * Math.sin(timeSec * 2.2 + obs.id);
          ctx.strokeStyle = theme.obstacleRune;
          ctx.globalAlpha = breathe;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3 + timeSec * 0.22;
            const px = Math.cos(a) * (r * 0.44);
            const py = Math.sin(a) * (r * 0.44);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();

          ctx.fillStyle = theme.crystalSpec;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = theme.sanctumTrim;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = theme.obstacleRune;
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (obs.shape === 'rect' && obs.width && obs.height) {
        const w = obs.width;
        const h = obs.height;
        const hw = w / 2;
        const hh = h / 2;
        const ch = Math.min(10, Math.min(w, h) * 0.24);

        const traceChamfer = (ox: number, oy: number, iw: number, ih: number, c: number) => {
          const x0 = ox - iw / 2;
          const y0 = oy - ih / 2;
          const x1 = ox + iw / 2;
          const y1 = oy + ih / 2;
          ctx.beginPath();
          ctx.moveTo(x0 + c, y0);
          ctx.lineTo(x1 - c, y0);
          ctx.lineTo(x1, y0 + c);
          ctx.lineTo(x1, y1 - c);
          ctx.lineTo(x1 - c, y1);
          ctx.lineTo(x0 + c, y1);
          ctx.lineTo(x0, y1 - c);
          ctx.lineTo(x0, y0 + c);
          ctx.closePath();
        };

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        traceChamfer(5, 8, w, h, ch);
        ctx.fill();

        // Carved stone barrier body
        ctx.fillStyle = theme.obstacleBody;
        ctx.strokeStyle = pulse > 0.1 ? '#FFFFFF' : theme.obstacleRune;
        ctx.lineWidth = 2.2;
        traceChamfer(0, 0, w, h, ch);
        ctx.fill();
        ctx.stroke();

        // Raised inner stone cap
        ctx.fillStyle = theme.obstacleCap;
        traceChamfer(-1, -1.5, Math.max(8, w - 12), Math.max(8, h - 12), Math.max(3, ch - 3));
        ctx.fill();

        // Subtle central inlay line
        ctx.strokeStyle = theme.sanctumTrim;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (w >= h) {
          ctx.moveTo(-hw + 16, 0);
          ctx.lineTo(hw - 16, 0);
        } else {
          ctx.moveTo(0, -hh + 16);
          ctx.lineTo(0, hh - 16);
        }
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}
