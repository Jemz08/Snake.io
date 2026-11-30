import type { SkinDef, Snake, SnakeArchetype } from '../types';

/**
 * High-Craft Top-Down 3D Armored Snake Model Renderer
 *
 * Pre-bakes directional-lit, multi-faceted 3D top-down sprites (sculpted head,
 * overlapping interlocking armor plates A/B, and custom tapered tail tip) into
 * lightweight offscreen canvases cached once per skinId.
 *
 * At runtime, each snake renders via fast GPU-blitted drawImage calls along an
 * arc-length-sampled spine over a seamless recessed inner joint core—delivering
 * Three.js-grade top-down 3D depth with zero gaps on turns and 120–144 FPS
 * scalability across 30+ arena snakes.
 */

export type CanvasLike =
  | HTMLCanvasElement
  | {
      width: number;
      height: number;
      getContext(type: '2d'): CanvasRenderingContext2D | null;
    };

let customCanvasFactory: ((w: number, h: number) => CanvasLike) | null = null;

/** Optional hook for headless verification/asset-export harnesses. */
export function setSnakeCanvasFactory(fn: ((w: number, h: number) => CanvasLike) | null): void {
  customCanvasFactory = fn;
}

function createCanvas(w: number, h: number): CanvasLike | null {
  if (customCanvasFactory) return customCanvasFactory(w, h);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// ============================================================================
// 1. COLOR & 3D PBR LIGHTING MATH
// ============================================================================

interface RGB {
  r: number;
  g: number;
  b: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function parseHex(hex: string): RGB {
  if (!hex || typeof hex !== 'string') return { r: 148, g: 163, b: 184 };
  let h = hex.trim();
  if (h.startsWith('rgb')) {
    const m = h.match(/\d+/g);
    if (m && m.length >= 3) {
      return { r: Number(m[0]), g: Number(m[1]), b: Number(m[2]) };
    }
  }
  if (h.startsWith('#')) h = h.slice(1);
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return { r: 148, g: 163, b: 184 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbStr(c: RGB, a = 1): string {
  const r = Math.round(clamp(c.r, 0, 255));
  const g = Math.round(clamp(c.g, 0, 255));
  const b = Math.round(clamp(c.b, 0, 255));
  return a >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${clamp(a, 0, 1).toFixed(3)})`;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const k = clamp(t, 0, 1);
  return {
    r: a.r + (b.r - a.r) * k,
    g: a.g + (b.g - a.g) * k,
    b: a.b + (b.b - a.b) * k,
  };
}

function mixHex(hexA: string, hexB: string, t: number): string {
  return rgbStr(mixRgb(parseHex(hexA), parseHex(hexB), t));
}

function shadeHex(hex: string, factor: number): string {
  const c = parseHex(hex);
  if (factor >= 0) {
    return rgbStr(mixRgb(c, { r: 255, g: 255, b: 255 }, factor));
  }
  return rgbStr(mixRgb(c, { r: 5, g: 8, b: 15 }, -factor));
}

function withAlpha(hex: string, alpha: number): string {
  return rgbStr(parseHex(hex), alpha);
}

function luminance(hex: string): number {
  const c = parseHex(hex);
  return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
}

type Vec3 = [number, number, number];

function norm3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// Direct Top-Down Camera Studio Light Rig (upper-left key + soft cool rim fill)
const KEY_LIGHT: Vec3 = norm3([0.36, -0.54, 0.76]);
const FILL_LIGHT: Vec3 = norm3([-0.46, 0.48, 0.74]);
const HALF_KEY: Vec3 = norm3([KEY_LIGHT[0], KEY_LIGHT[1], KEY_LIGHT[2] + 1]);

interface FacetMat {
  base: string;
  light?: string;
  dark?: string;
  spec?: string;
  metallic?: number;
  gloss?: number;
  translucent?: number;
  emissive?: string;
  emissiveAmt?: number;
  edgeColor?: string;
  edgeAlpha?: number;
  edgeWidth?: number;
  alpha?: number;
}

function computePolygonNormal(pts: Vec3[]): Vec3 {
  let nx = 0;
  let ny = 0;
  let nz = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const cur = pts[i];
    const nxt = pts[(i + 1) % n];
    nx += (cur[1] - nxt[1]) * (cur[2] + nxt[2]);
    ny += (cur[2] - nxt[2]) * (cur[0] + nxt[0]);
    nz += (cur[0] - nxt[0]) * (cur[1] + nxt[1]);
  }
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-5) return [0, 0, 1];
  if (nz < 0) return [-nx / len, -ny / len, -nz / len];
  return [nx / len, ny / len, nz / len];
}

function drawFacet3D(
  ctx: CanvasRenderingContext2D,
  pts: Vec3[],
  cx: number,
  cy: number,
  scale: number,
  mat: FacetMat
): void {
  if (pts.length < 3) return;
  const N = computePolygonNormal(pts);
  const diffKey = Math.max(0, dot3(N, KEY_LIGHT));
  const diffFill = Math.max(0, dot3(N, FILL_LIGHT));
  const gloss = mat.gloss ?? 0.55;
  const metallic = mat.metallic ?? 0.25;
  const shininess = 8 + gloss * 48;
  const spec = Math.pow(Math.max(0, dot3(N, HALF_KEY)), shininess) * (0.24 + gloss * 0.76);
  const fresnel = Math.pow(1 - clamp(N[2], 0, 1), 2.2);

  const baseRgb = parseHex(mat.base);
  const darkRgb = mat.dark ? parseHex(mat.dark) : mixRgb(baseRgb, { r: 5, g: 8, b: 16 }, 0.62);
  const lightRgb = mat.light ? parseHex(mat.light) : mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.45);
  const specRgb = mat.spec
    ? parseHex(mat.spec)
    : mixRgb({ r: 255, g: 255, b: 255 }, lightRgb, metallic * 0.65);

  const litFactor = clamp(diffKey * 0.84 + diffFill * 0.26, 0, 1.15);
  let faceRgb =
    litFactor < 0.52
      ? mixRgb(darkRgb, baseRgb, litFactor / 0.52)
      : mixRgb(baseRgb, lightRgb, clamp((litFactor - 0.52) / 0.58, 0, 1));

  if (mat.translucent && mat.translucent > 0) {
    faceRgb = mixRgb(faceRgb, lightRgb, mat.translucent * (0.24 + fresnel * 0.36));
  }
  if (spec > 0.02) {
    faceRgb = mixRgb(faceRgb, specRgb, clamp(spec * (0.55 + metallic * 0.35), 0, 0.9));
  }
  if (mat.emissive && mat.emissiveAmt) {
    faceRgb = mixRgb(faceRgb, parseHex(mat.emissive), clamp(mat.emissiveAmt, 0, 1));
  }

  let hiIdx = 0;
  let loIdx = 0;
  let hiScore = -1e9;
  let loScore = 1e9;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const score = p[2] * 1.48 + p[0] * KEY_LIGHT[0] * 0.42 + p[1] * KEY_LIGHT[1] * 0.42;
    if (score > hiScore) {
      hiScore = score;
      hiIdx = i;
    }
    if (score < loScore) {
      loScore = score;
      loIdx = i;
    }
  }

  const xHi = cx + pts[hiIdx][0] * scale;
  const yHi = cy + pts[hiIdx][1] * scale;
  const xLo = cx + pts[loIdx][0] * scale;
  const yLo = cy + pts[loIdx][1] * scale;
  const alpha = mat.alpha ?? 1;

  ctx.beginPath();
  ctx.moveTo(cx + pts[0][0] * scale, cy + pts[0][1] * scale);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(cx + pts[i][0] * scale, cy + pts[i][1] * scale);
  }
  ctx.closePath();

  if (Math.hypot(xHi - xLo, yHi - yLo) > 2) {
    const grad = ctx.createLinearGradient(xHi, yHi, xLo, yLo);
    const hiColor = mixRgb(faceRgb, lightRgb, 0.25 + gloss * 0.14);
    const loColor = mixRgb(faceRgb, darkRgb, 0.26);
    grad.addColorStop(0, rgbStr(hiColor, alpha));
    grad.addColorStop(0.54, rgbStr(faceRgb, alpha));
    grad.addColorStop(1, rgbStr(loColor, alpha));
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = rgbStr(faceRgb, alpha);
  }
  ctx.fill();

  if (mat.edgeColor && (mat.edgeAlpha ?? 0.35) > 0.01) {
    ctx.strokeStyle = withAlpha(mat.edgeColor, mat.edgeAlpha ?? 0.35);
    ctx.lineWidth = mat.edgeWidth ?? 1.1;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawSymFacet3D(
  ctx: CanvasRenderingContext2D,
  leftPts: Vec3[],
  cx: number,
  cy: number,
  scale: number,
  mat: FacetMat
): void {
  drawFacet3D(ctx, leftPts, cx, cy, scale, mat);
  const rightPts: Vec3[] = leftPts.map(([x, y, z]) => [x, -y, z]);
  drawFacet3D(ctx, rightPts, cx, cy, scale, mat);
}

function drawChevronPlateMesh(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  cfg: {
    frontX: number;
    midX: number;
    rearTipX: number;
    wingRearX: number;
    shoulderW: number;
    frontW: number;
    ridgeH: number;
    shoulderH: number;
    mat: FacetMat;
    ridgeHighlight?: string;
    ridgeHighlightWidth?: number;
    outerRimColor?: string;
  }
): void {
  const {
    frontX,
    midX,
    rearTipX,
    wingRearX,
    shoulderW,
    frontW,
    ridgeH,
    shoulderH,
    mat,
  } = cfg;

  // Baked deep 3D ambient-occlusion contact drop shadow behind overhanging rear chevron
  ctx.save();
  ctx.shadowColor = 'rgba(2, 4, 10, 0.85)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetX = -5;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = 'rgba(3, 6, 14, 0.55)';
  ctx.beginPath();
  ctx.moveTo(cx + frontX * scale, cy);
  ctx.lineTo(cx + midX * scale, cy - shoulderW * scale);
  ctx.lineTo(cx + wingRearX * scale, cy - shoulderW * 0.72 * scale);
  ctx.lineTo(cx + rearTipX * scale, cy);
  ctx.lineTo(cx + wingRearX * scale, cy + shoulderW * 0.72 * scale);
  ctx.lineTo(cx + midX * scale, cy + shoulderW * scale);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Front tuck-under sloped bevel facets
  drawSymFacet3D(
    ctx,
    [
      [frontX, 0, ridgeH * 0.76],
      [frontX * 0.78, -frontW, shoulderH * 0.62],
      [midX, -shoulderW, shoulderH * 0.34],
      [midX + 0.08, 0, ridgeH],
    ],
    cx,
    cy,
    scale,
    mat
  );

  // Main sweeping dorsal chevron armor planes
  drawSymFacet3D(
    ctx,
    [
      [midX + 0.08, 0, ridgeH],
      [midX, -shoulderW, shoulderH * 0.34],
      [wingRearX, -shoulderW * 0.76, 0.16],
      [rearTipX, 0, ridgeH * 0.58],
    ],
    cx,
    cy,
    scale,
    mat
  );

  // Outer chamfered thickness bevel rim
  drawSymFacet3D(
    ctx,
    [
      [midX, -shoulderW, shoulderH * 0.34],
      [midX - 0.10, -shoulderW * 1.05, 0.05],
      [wingRearX - 0.05, -shoulderW * 0.78, 0.04],
      [wingRearX, -shoulderW * 0.76, 0.16],
    ],
    cx,
    cy,
    scale,
    {
      ...mat,
      base: cfg.outerRimColor || mat.dark || shadeHex(mat.base, -0.38),
      edgeAlpha: (mat.edgeAlpha ?? 0.35) * 0.75,
    }
  );

  // Crisp central dorsal ridge specular highlight
  if (cfg.ridgeHighlight) {
    ctx.save();
    ctx.strokeStyle = cfg.ridgeHighlight;
    ctx.lineWidth = cfg.ridgeHighlightWidth ?? 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + frontX * 0.86 * scale, cy);
    ctx.lineTo(cx + (midX + 0.08) * scale, cy);
    ctx.lineTo(cx + rearTipX * 0.96 * scale, cy);
    ctx.stroke();
    ctx.restore();
  }
}

function drawCurvedHornPair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  pts: Array<[number, number, number, number]>,
  mat: FacetMat,
  glowTip?: string
): void {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = -2;
    ctx.shadowOffsetY = 2;

    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0, w0, z0] = pts[i];
      const [x1, y1, w1, z1] = pts[i + 1];
      const dx = x1 - x0;
      const dy = (y1 - y0) * side;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      const c0: Vec3 = [x0, y0 * side, z0 + w0 * 0.65];
      const c1: Vec3 = [x1, y1 * side, z1 + w1 * 0.65];
      const o0: Vec3 = [x0 + nx * w0 * side, y0 * side + ny * w0 * side, z0 * 0.6];
      const o1: Vec3 = [x1 + nx * w1 * side, y1 * side + ny * w1 * side, z1 * 0.6];
      const in0: Vec3 = [x0 - nx * w0 * side, y0 * side - ny * w0 * side, z0 * 0.72];
      const in1: Vec3 = [x1 - nx * w1 * side, y1 * side - ny * w1 * side, z1 * 0.72];

      drawFacet3D(ctx, [c0, o0, o1, c1], cx, cy, scale, mat);
      drawFacet3D(ctx, [c0, c1, in1, in0], cx, cy, scale, mat);
    }

    if (glowTip) {
      ctx.shadowColor = 'rgba(0,0,0,0)';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      const tip = pts[pts.length - 1];
      drawBakedGlow(
        ctx,
        cx + tip[0] * scale,
        cy + tip[1] * side * scale,
        scale * 0.28,
        glowTip,
        0.55
      );
    }
    ctx.restore();
  }
}

function drawBakedGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  intensity = 0.65
): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, withAlpha('#ffffff', intensity * 0.82));
  g.addColorStop(0.28, withAlpha(color, intensity));
  g.addColorStop(0.65, withAlpha(color, intensity * 0.34));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawPredatorEyes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  opts: {
    x: number;
    y: number;
    len: number;
    wid: number;
    slant: number;
    iris: string;
    core?: string;
    socket?: string;
    glow?: number;
  }
): void {
  for (const side of [-1, 1]) {
    const ex = cx + opts.x * scale;
    const ey = cy + opts.y * side * scale;
    const l = opts.len * scale;
    const w = opts.wid * scale;

    if ((opts.glow ?? 0.55) > 0) {
      drawBakedGlow(ctx, ex, ey, l * 1.65, opts.iris, opts.glow ?? 0.55);
    }

    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(opts.slant * side);

    // Sculpted recessed eye socket
    ctx.fillStyle = opts.socket || '#04070e';
    ctx.beginPath();
    ctx.moveTo(l * 1.18, 0);
    ctx.quadraticCurveTo(0, -w * 1.32, -l * 1.12, 0);
    ctx.quadraticCurveTo(0, w * 1.32, l * 1.18, 0);
    ctx.closePath();
    ctx.fill();

    // High-luminosity glowing predator iris
    const grad = ctx.createLinearGradient(-l, 0, l, 0);
    grad.addColorStop(0, shadeHex(opts.iris, -0.2));
    grad.addColorStop(0.5, opts.iris);
    grad.addColorStop(1, opts.core || '#ffffff');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(l * 0.96, 0);
    ctx.quadraticCurveTo(0, -w * 0.92, -l * 0.90, 0);
    ctx.quadraticCurveTo(0, w * 0.92, l * 0.96, 0);
    ctx.closePath();
    ctx.fill();

    // Crisp hot center glint
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.ellipse(l * 0.24, -w * 0.12 * side, l * 0.28, w * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ============================================================================
// 2. ARCHETYPE MATERIAL PALETTE RESOLVER (PRESERVES ALL 99 SKIN VARIANTS!)
// ============================================================================

interface ArchetypePalette {
  armorBase: string;
  armorLight: string;
  armorDark: string;
  armorSpec: string;
  jointColor: string;
  trimBase: string;
  trimLight: string;
  trimDark: string;
  glowMain: string;
  glowAlt: string;
  glowHot: string;
  eyeMain: string;
  eyeCore: string;
  isRainbow: boolean;
}

function resolvePalette(arch: SnakeArchetype, skin: SkinDef): ArchetypePalette {
  const p = skin.primaryColor || '#38bdf8';
  const s = skin.secondaryColor || shadeHex(p, -0.35);
  const a = skin.accentColor || '#facc15';
  const g = skin.coreGlow || a;
  const e = skin.eyeColor || a;
  const isRainbow = skin.pattern === 'rainbow' || skin.rarity === 'secret';

  const pal: ArchetypePalette = {
    armorBase: p,
    armorLight: shadeHex(p, 0.36),
    armorDark: shadeHex(p, -0.52),
    armorSpec: '#ffffff',
    jointColor: mixHex(s, '#060912', 0.65),
    trimBase: a,
    trimLight: shadeHex(a, 0.45),
    trimDark: shadeHex(a, -0.45),
    glowMain: g,
    glowAlt: a,
    glowHot: '#ffffff',
    eyeMain: e,
    eyeCore: '#ffffff',
    isRainbow,
  };

  switch (arch) {
    case 'angel': {
      const isLightSkin = luminance(p) > 0.65;
      pal.armorBase = isLightSkin ? mixHex(p, '#f8fafc', 0.55) : p;
      pal.armorLight = '#ffffff';
      pal.armorDark = isLightSkin ? mixHex(p, '#94a3b8', 0.52) : shadeHex(p, -0.45);
      pal.jointColor = isLightSkin ? '#cbd5e1' : shadeHex(p, -0.55);
      pal.trimBase = skin.id === 'angel-acolyte' ? '#e2c275' : mixHex(a, '#f59e0b', 0.52);
      pal.trimLight = '#fef9c3';
      pal.trimDark = '#b45309';
      pal.glowMain = mixHex(a, '#fde047', 0.65);
      pal.eyeMain = skin.id === 'angel-seraph' ? '#f59e0b' : e;
      break;
    }

    case 'devil': {
      // Sculpted obsidian-charcoal armor + razor-vivid crimson horns & flank spikes
      pal.armorBase = mixHex(p, '#181820', 0.68);
      pal.armorLight = mixHex(p, '#464655', 0.58);
      pal.armorDark = '#07080d';
      pal.jointColor = '#09070c';
      const hornCol = luminance(a) > 0.14 ? a : '#ef4444';
      pal.trimBase = skin.id === 'devil-imp' ? '#ef4444' : hornCol;
      pal.trimLight = shadeHex(pal.trimBase, 0.35);
      pal.trimDark = shadeHex(pal.trimBase, -0.52);
      pal.glowMain = pal.trimBase;
      pal.eyeMain = '#ff2a3c';
      pal.eyeCore = '#fef08a';
      break;
    }

    case 'blackhole': {
      // Deep obsidian-indigo void armor + blazing luminous violet rift energy
      pal.armorBase = mixHex(p, '#140d28', 0.64);
      pal.armorLight = mixHex(a, '#4c1d95', 0.58);
      pal.armorDark = '#060310';
      pal.jointColor = '#080514';
      pal.trimBase = mixHex(a, '#a855f7', 0.45);
      pal.trimLight = '#f3e8ff';
      pal.trimDark = '#3b0764';
      pal.glowMain = a;
      pal.glowAlt = '#d946ef';
      pal.eyeMain = '#e879f9';
      pal.eyeCore = '#ffffff';
      break;
    }

    case 'robot': {
      const isGoldMecha = skin.id === 'golden-mecha';
      if (isGoldMecha) {
        pal.armorBase = '#eab308';
        pal.armorLight = '#fef08a';
        pal.armorDark = '#854d0e';
        pal.jointColor = '#1e293b';
      } else {
        pal.armorBase = mixHex(p, '#e2ebf5', 0.68);
        pal.armorLight = '#ffffff';
        pal.armorDark = mixHex(p, '#55657d', 0.58);
        pal.jointColor = '#141c2b';
      }
      pal.trimBase = '#94a3b8';
      pal.trimLight = '#f8fafc';
      pal.trimDark = '#334155';
      pal.glowMain = skin.id === 'robot-scrap' ? '#38bdf8' : a;
      pal.glowAlt = '#67e8f9';
      pal.eyeMain = pal.glowMain;
      break;
    }

    case 'dragon': {
      const isNeutralDark = luminance(p) < 0.14;
      pal.armorBase = isNeutralDark ? mixHex(p, '#b91c1c', 0.52) : p;
      pal.armorLight = shadeHex(pal.armorBase, 0.34);
      pal.armorDark = shadeHex(pal.armorBase, -0.52);
      pal.jointColor = shadeHex(pal.armorBase, -0.68);
      pal.trimBase = mixHex(a, '#f59e0b', 0.55);
      pal.trimLight = '#fef08a';
      pal.trimDark = '#92400e';
      pal.glowMain = pal.trimBase;
      pal.eyeMain = '#facc15';
      pal.eyeCore = '#ffffff';
      break;
    }

    case 'cyber': {
      // Deep jet-carbon stealth armor so neon cyan & vivid magenta circuitry GLOWS like laser etching!
      pal.armorBase = '#0e121c';
      pal.armorLight = '#2d3850';
      pal.armorDark = '#05070c';
      pal.jointColor = '#070a12';
      pal.glowMain = skin.id === 'cyber-viper' ? '#00e5ff' : a;
      const aRgb = parseHex(pal.glowMain);
      const sRgb = parseHex(s);
      // Compare normalized chromatic direction so dark teal (#0e7490) vs bright cyan (#22d3ee) isn't mistaken for a different hue
      const aSum = aRgb.r + aRgb.g + aRgb.b + 1;
      const sSum = sRgb.r + sRgb.g + sRgb.b + 1;
      const hueDiff =
        Math.abs(aRgb.r / aSum - sRgb.r / sSum) +
        Math.abs(aRgb.g / aSum - sRgb.g / sSum) +
        Math.abs(aRgb.b / aSum - sRgb.b / sSum);
      pal.glowAlt = hueDiff > 0.28 && luminance(s) > 0.22 ? s : '#f02fc2';
      pal.trimBase = pal.glowMain;
      pal.trimLight = '#ffffff';
      pal.trimDark = shadeHex(pal.glowMain, -0.45);
      pal.eyeMain = pal.glowAlt;
      break;
    }

    case 'phoenix': {
      pal.armorBase = mixHex(p, '#f97316', 0.45);
      pal.armorLight = '#fde047';
      pal.armorDark = mixHex(s, '#9a1c1c', 0.50);
      pal.jointColor = '#7c2d12';
      pal.trimBase = '#fbbf24';
      pal.trimLight = '#fef9c3';
      pal.trimDark = '#c2410c';
      pal.glowMain = '#ff6b1a';
      pal.glowAlt = '#fde047';
      pal.eyeMain = '#fef08a';
      break;
    }

    case 'frost': {
      pal.armorBase = mixHex(p, '#38bdf8', 0.48);
      pal.armorLight = '#e0f7ff';
      pal.armorDark = mixHex(s, '#075985', 0.48);
      pal.armorSpec = '#ffffff';
      pal.jointColor = '#0c4a6e';
      pal.trimBase = '#7dd3fc';
      pal.trimLight = '#ffffff';
      pal.trimDark = '#0284c7';
      pal.glowMain = '#7dd3fc';
      pal.glowAlt = '#e0f2fe';
      pal.eyeMain = '#ffffff';
      break;
    }

    case 'venom': {
      // Matte dark charcoal-obsidian scales + radioactive neon-lime acid spikes & veins!
      pal.armorBase = '#171c19';
      pal.armorLight = '#344038';
      pal.armorDark = '#070a08';
      pal.jointColor = '#090e0a';
      pal.trimBase = mixHex(a, '#84ff00', 0.55);
      pal.trimLight = '#e4ff9e';
      pal.trimDark = '#2d5c0b';
      pal.glowMain = '#76ff03';
      pal.glowAlt = '#4ade80';
      pal.eyeMain = '#b2ff59';
      break;
    }

    case 'storm': {
      pal.armorBase = mixHex(p, '#16233b', 0.64);
      pal.armorLight = mixHex(p, '#3c5580', 0.58);
      pal.armorDark = '#080f1d';
      pal.jointColor = '#0b1528';
      pal.trimBase = mixHex(a, '#38bdf8', 0.58);
      pal.trimLight = '#e0f2fe';
      pal.trimDark = '#1d4ed8';
      pal.glowMain = '#38bdf8';
      pal.glowAlt = '#93c5fd';
      pal.eyeMain = '#e0f2fe';
      break;
    }

    case 'phantom': {
      pal.armorBase = mixHex(p, '#170d33', 0.68);
      pal.armorLight = mixHex(a, '#6d28d9', 0.48);
      pal.armorDark = '#080414';
      pal.jointColor = '#100722';
      pal.trimBase = mixHex(a, '#a855f7', 0.58);
      pal.trimLight = '#f5d0fe';
      pal.trimDark = '#4c1d95';
      pal.glowMain = mixHex(a, '#9333ea', 0.48);
      pal.glowAlt = '#e879f9';
      pal.eyeMain = '#f5d0fe';
      break;
    }

    case 'vampire': {
      pal.armorBase = mixHex(p, '#181820', 0.72);
      pal.armorLight = '#3d3d4b';
      pal.armorDark = '#08070c';
      pal.jointColor = '#100910';
      pal.trimBase = mixHex(a, '#dc2626', 0.58);
      pal.trimLight = '#f87171';
      pal.trimDark = '#7f1d1d';
      pal.glowMain = pal.trimBase;
      pal.glowAlt = '#e2e8f0';
      pal.eyeMain = '#ff2a55';
      break;
    }

    case 'chrono': {
      pal.armorBase = mixHex(s, '#211912', 0.66);
      pal.armorLight = mixHex(p, '#68502b', 0.56);
      pal.armorDark = '#0e0a06';
      pal.jointColor = '#16100a';
      pal.trimBase = mixHex(a, '#f5c542', 0.66);
      pal.trimLight = '#fef9c3';
      pal.trimDark = '#92400e';
      pal.glowMain = '#fbbf24';
      pal.glowAlt = '#fef3c7';
      pal.eyeMain = '#fde047';
      break;
    }

    case 'ninja': {
      const isWhiteKage = skin.id === 'ninja-kage';
      pal.armorBase = isWhiteKage ? '#e2e8f0' : '#161820';
      pal.armorLight = isWhiteKage ? '#ffffff' : '#3a4052';
      pal.armorDark = isWhiteKage ? '#64748b' : '#08090d';
      pal.jointColor = '#0c0d12';
      pal.trimBase = skin.id === 'ninja-shadow' || skin.id === 'ninja-genin' ? '#e11d48' : a;
      pal.trimLight = shadeHex(pal.trimBase, 0.36);
      pal.trimDark = shadeHex(pal.trimBase, -0.52);
      pal.glowMain = pal.trimBase;
      pal.eyeMain = pal.trimBase;
      break;
    }

    case 'crystal': {
      pal.armorBase = mixHex(p, '#c084fc', 0.38);
      pal.armorLight = '#fdf4ff';
      pal.armorDark = mixHex(s, '#6d28d9', 0.42);
      pal.jointColor = '#4c1d95';
      pal.trimBase = mixHex(a, '#38bdf8', 0.48);
      pal.trimLight = '#e0f2fe';
      pal.trimDark = '#0284c7';
      pal.glowMain = '#f472b6';
      pal.glowAlt = '#67e8f9';
      pal.eyeMain = '#ffffff';
      break;
    }

    case 'alien': {
      const isPurpleBase = parseHex(p).b > parseHex(p).g + 25;
      pal.armorBase = isPurpleBase ? p : '#6b21a8';
      pal.armorLight = '#a855f7';
      pal.armorDark = '#2e1065';
      pal.jointColor = '#1c0938';
      pal.trimBase = mixHex(a, '#84ff19', 0.62);
      pal.trimLight = '#e4ff9e';
      pal.trimDark = '#365e0d';
      pal.glowMain = '#84ff19';
      pal.glowAlt = '#4ade80';
      pal.eyeMain = '#d9f99d';
      break;
    }
  }

  return pal;
}

// ============================================================================
// 3. BAKED 3D SPRITE CONSTANTS & MOTIF HELPERS
// ============================================================================

interface CachedSnakeRig {
  archetype: SnakeArchetype;
  palette: ArchetypePalette;
  headCanvas: CanvasLike;
  plateA: CanvasLike;
  plateB: CanvasLike;
  tailCanvas: CanvasLike;
  pitchRatio: number;
  headScaleMult: number;
  hasTongue: boolean;
}

const HEAD_CANVAS_SIZE = 240;
const HEAD_CX = 120;
const HEAD_CY = 120;
const HEAD_UNIT = 40;

const PLATE_CANVAS_SIZE = 176;
const PLATE_CX = 88;
const PLATE_CY = 88;
const PLATE_UNIT = 32;

const TAIL_CANVAS_W = 200;
const TAIL_CANVAS_H = 152;
const TAIL_ANCHOR_X = 136;
const TAIL_ANCHOR_Y = 76;
const TAIL_UNIT = 28;

function drawGearMotif(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  teeth: number,
  pal: ArchetypePalette,
  rot = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  drawBakedGlow(ctx, 0, 0, r * 1.55, pal.glowMain, 0.36);

  ctx.beginPath();
  const inner = r * 0.78;
  const outer = r * 1.12;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.28) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.78) / teeth) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    else ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
    ctx.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer);
    ctx.lineTo(Math.cos(a3) * inner, Math.sin(a3) * inner);
  }
  ctx.closePath();

  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, pal.trimLight);
  g.addColorStop(0.5, pal.trimBase);
  g.addColorStop(1, pal.trimDark);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = withAlpha(pal.trimLight, 0.8);
  ctx.lineWidth = 1.0;
  ctx.stroke();

  ctx.fillStyle = '#120d08';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.trimBase;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-r * 0.46, 0);
  ctx.lineTo(r * 0.46, 0);
  ctx.moveTo(0, -r * 0.46);
  ctx.lineTo(0, r * 0.46);
  ctx.stroke();

  ctx.fillStyle = pal.trimLight;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrystalShard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  wid: number,
  angle: number,
  base: string,
  light: string,
  dark: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const ptsL: Vec3[] = [
    [len, 0, 0.18],
    [0.18 * len, -wid, 0.24],
    [-len * 0.55, 0, 0.18],
    [0.18 * len, 0, 0.94],
  ];
  const ptsR: Vec3[] = [
    [len, 0, 0.18],
    [0.18 * len, 0, 0.94],
    [-len * 0.55, 0, 0.18],
    [0.18 * len, wid, 0.24],
  ];
  const mat: FacetMat = {
    base,
    light,
    dark,
    gloss: 0.92,
    translucent: 0.48,
    edgeColor: '#ffffff',
    edgeAlpha: 0.62,
    edgeWidth: 0.95,
  };
  drawFacet3D(ctx, ptsL, 0, 0, 1, mat);
  drawFacet3D(ctx, ptsR, 0, 0, 1, mat);
  ctx.restore();
}

// ============================================================================
// 4. HEAD BAKERS (16 DISTINCT SCULPTED TOP-DOWN 3D HEADS)
// ============================================================================

function bakeHeadSprite(arch: SnakeArchetype, pal: ArchetypePalette): CanvasLike | null {
  const canvas = createCanvas(HEAD_CANVAS_SIZE, HEAD_CANVAS_SIZE);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = HEAD_CX;
  const cy = HEAD_CY;
  const S = HEAD_UNIT;

  const armorMat: FacetMat = {
    base: pal.armorBase,
    light: pal.armorLight,
    dark: pal.armorDark,
    spec: pal.armorSpec,
    metallic: arch === 'robot' || arch === 'chrono' || arch === 'storm' ? 0.75 : arch === 'angel' ? 0.35 : 0.28,
    gloss: arch === 'crystal' || arch === 'frost' || arch === 'alien' ? 0.9 : arch === 'ninja' || arch === 'venom' ? 0.34 : 0.64,
    translucent: arch === 'crystal' || arch === 'frost' ? 0.46 : arch === 'phantom' ? 0.35 : 0,
    edgeColor:
      arch === 'frost' || arch === 'crystal'
        ? '#ffffff'
        : arch === 'angel'
          ? pal.trimLight
          : shadeHex(pal.armorLight, 0.16),
    edgeAlpha: arch === 'frost' || arch === 'crystal' ? 0.58 : 0.28,
    edgeWidth: 1.05,
  };

  const trimMat: FacetMat = {
    base: pal.trimBase,
    light: pal.trimLight,
    dark: pal.trimDark,
    metallic: 0.84,
    gloss: 0.86,
    edgeColor: pal.trimLight,
    edgeAlpha: 0.48,
    edgeWidth: 0.95,
  };

  // Universal feathered head grounding shadow (soft radial falloff for clean edges on any surface)
  ctx.save();
  const shGrad = ctx.createRadialGradient(
    cx - S * 0.08,
    cy + S * 0.14,
    S * 0.22,
    cx - S * 0.08,
    cy + S * 0.14,
    S * 1.18
  );
  shGrad.addColorStop(0, 'rgba(2, 5, 12, 0.48)');
  shGrad.addColorStop(0.62, 'rgba(2, 5, 12, 0.24)');
  shGrad.addColorStop(1, 'rgba(2, 5, 12, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.arc(cx - S * 0.08, cy + S * 0.14, S * 1.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  switch (arch) {
    case 'angel': {
      // Sweeping 4-blade feathered white-pearl cheek wings with gold spine trim
      for (const side of [-1, 1]) {
        const feathers: Array<[number, number, number, number]> = [
          [0.06, 2.02, -0.44, 1.56],
          [-0.26, 1.84, -0.72, 1.32],
          [-0.56, 1.54, -0.94, 1.02],
          [-0.82, 1.16, -1.04, 0.68],
        ];
        feathers.forEach(([tx, ty, bx, by], fi) => {
          const z = 0.72 - fi * 0.11;
          drawFacet3D(
            ctx,
            [
              [0.12 - fi * 0.16, side * 0.52, z + 0.14],
              [tx, side * ty, z * 0.74],
              [bx, side * by, z * 0.42],
              [-0.44 - fi * 0.14, side * 0.46, z * 0.78],
            ],
            cx,
            cy,
            S,
            {
              base: pal.armorBase,
              light: '#ffffff',
              dark: pal.armorDark,
              gloss: 0.72,
              edgeColor: pal.trimBase,
              edgeAlpha: 0.52,
              edgeWidth: 1.1,
            }
          );
        });
      }

      // Sculpted pearl diamond-kite celestial skull
      drawSymFacet3D(
        ctx,
        [
          [1.30, 0, 0.58],
          [0.54, -0.56, 0.74],
          [0.08, 0, 1.08],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      drawSymFacet3D(
        ctx,
        [
          [0.54, -0.56, 0.74],
          [-0.22, -0.84, 0.50],
          [-0.86, -0.44, 0.36],
          [-0.74, 0, 0.86],
          [0.08, 0, 1.08],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      drawSymFacet3D(
        ctx,
        [
          [-0.74, 0, 0.86],
          [-0.86, -0.44, 0.36],
          [-1.04, 0, 0.46],
        ],
        cx,
        cy,
        S,
        armorMat
      );

      // Ornate golden brow chevron & forehead crest
      drawSymFacet3D(
        ctx,
        [
          [0.98, 0, 0.90],
          [0.16, -0.58, 0.94],
          [-0.12, -0.44, 0.88],
          [0.54, 0, 1.14],
        ],
        cx,
        cy,
        S,
        trimMat
      );
      drawFacet3D(
        ctx,
        [
          [0.44, 0, 1.18],
          [0.02, -0.15, 1.10],
          [-0.46, 0, 1.02],
          [0.02, 0.15, 1.10],
        ],
        cx,
        cy,
        S,
        trimMat
      );

      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.44,
        y: 0.44,
        len: 0.28,
        wid: 0.12,
        slant: -0.34,
        iris: pal.eyeMain,
        core: '#ffffff',
        socket: '#92400e',
        glow: 0.62,
      });

      // Luminous hovering 3D Golden Halo ring slightly forward of snout/crown
      const hx = cx + S * 1.44;
      drawBakedGlow(ctx, hx, cy, S * 0.84, pal.glowMain, 0.58);
      ctx.save();
      ctx.strokeStyle = pal.trimDark;
      ctx.lineWidth = S * 0.19;
      ctx.beginPath();
      ctx.ellipse(hx, cy, S * 0.27, S * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();

      const haloGrad = ctx.createLinearGradient(hx - S * 0.24, cy - S * 0.68, hx + S * 0.24, cy + S * 0.68);
      haloGrad.addColorStop(0, '#ffffff');
      haloGrad.addColorStop(0.32, pal.trimLight);
      haloGrad.addColorStop(0.75, pal.trimBase);
      haloGrad.addColorStop(1, pal.trimDark);
      ctx.strokeStyle = haloGrad;
      ctx.lineWidth = S * 0.13;
      ctx.beginPath();
      ctx.ellipse(hx, cy, S * 0.27, S * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'devil': {
      // Thick, bold swept crimson-scarlet demonic horns
      drawCurvedHornPair(
        ctx,
        cx,
        cy,
        S,
        [
          [0.02, 0.54, 0.30, 0.64],
          [0.52, 1.04, 0.25, 0.80],
          [1.12, 1.12, 0.17, 0.90],
          [1.64, 0.78, 0.05, 0.98],
        ],
        {
          ...trimMat,
          gloss: 0.82,
          emissive: pal.glowMain,
          emissiveAmt: 0.26,
        },
        pal.glowMain
      );

      // Aggressive angular obsidian demon skull
      drawSymFacet3D(
        ctx,
        [
          [1.26, 0, 0.54],
          [0.64, -0.48, 0.68],
          [0.18, 0, 1.06],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      drawSymFacet3D(
        ctx,
        [
          [0.64, -0.48, 0.68],
          [-0.10, -0.92, 0.58],
          [-0.82, -0.62, 0.38],
          [-0.72, 0, 0.88],
          [0.18, 0, 1.06],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      // Crimson jaw barbs flaring cleanly backward
      drawSymFacet3D(
        ctx,
        [
          [-0.32, -0.82, 0.44],
          [-1.04, -1.04, 0.26],
          [-0.82, -0.44, 0.36],
        ],
        cx,
        cy,
        S,
        trimMat
      );
      // Central dark-obsidian ridge plate
      drawFacet3D(
        ctx,
        [
          [0.96, 0, 0.88],
          [0.18, -0.18, 1.12],
          [-0.76, 0, 0.90],
          [0.18, 0.18, 1.12],
        ],
        cx,
        cy,
        S,
        { ...armorMat, light: '#565664', edgeColor: pal.trimBase, edgeAlpha: 0.45 }
      );

      // Blazing fierce crimson demonic eyes
      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.46,
        y: 0.44,
        len: 0.34,
        wid: 0.14,
        slant: -0.42,
        iris: pal.eyeMain,
        core: pal.eyeCore,
        glow: 0.92,
      });
      break;
    }

    case 'blackhole': {
      // Jagged cosmic dark-violet swept crest horns
      drawCurvedHornPair(
        ctx,
        cx,
        cy,
        S,
        [
          [-0.12, 0.56, 0.28, 0.58],
          [0.48, 1.00, 0.21, 0.74],
          [1.14, 0.86, 0.12, 0.86],
          [1.58, 0.44, 0.04, 0.94],
        ],
        {
          base: pal.armorLight,
          light: pal.trimLight,
          dark: pal.armorDark,
          gloss: 0.88,
          edgeColor: pal.trimBase,
          edgeAlpha: 0.72,
        }
      );

      // Angular cosmic obsidian-indigo crystal head
      drawSymFacet3D(
        ctx,
        [
          [1.40, 0, 0.66],
          [0.54, -0.74, 0.74],
          [-0.36, -0.88, 0.52],
          [-0.94, -0.34, 0.38],
          [-0.88, 0, 0.86],
          [0.24, 0, 1.08],
        ],
        cx,
        cy,
        S,
        {
          ...armorMat,
          edgeColor: pal.trimBase,
          edgeAlpha: 0.58,
          edgeWidth: 1.3,
        }
      );

      // Detached floating glowing void crystal shards
      for (const side of [-1, 1]) {
        drawBakedGlow(ctx, cx - S * 0.26, cy + side * S * 1.24, S * 0.42, pal.glowMain, 0.48);
        drawCrystalShard(
          ctx,
          cx - S * 0.26,
          cy + side * S * 1.24,
          S * 0.44,
          S * 0.15,
          side * 0.42,
          pal.trimBase,
          pal.trimLight,
          pal.trimDark
        );
      }

      // ICONIC LARGE LUMINOUS VERTICAL VOID SINGULARITY EYE ON CROWN!
      const rx = cx + S * 0.20;
      drawBakedGlow(ctx, rx, cy, S * 1.02, pal.glowMain, 0.85);
      drawFacet3D(
        ctx,
        [
          [0.98, 0, 1.14],
          [0.20, -0.44, 1.10],
          [-0.54, 0, 1.06],
          [0.20, 0.44, 1.10],
        ],
        cx,
        cy,
        S,
        {
          base: '#120529',
          light: pal.trimBase,
          dark: '#04010a',
          edgeColor: pal.trimLight,
          edgeAlpha: 0.9,
          edgeWidth: 1.5,
        }
      );
      ctx.save();
      const slitGrad = ctx.createLinearGradient(cx - S * 0.40, cy, cx + S * 0.84, cy);
      slitGrad.addColorStop(0, pal.glowAlt);
      slitGrad.addColorStop(0.5, '#ffffff');
      slitGrad.addColorStop(1, pal.glowAlt);
      ctx.fillStyle = slitGrad;
      ctx.beginPath();
      ctx.moveTo(cx + S * 0.86, cy);
      ctx.quadraticCurveTo(rx, cy - S * 0.24, cx - S * 0.40, cy);
      ctx.quadraticCurveTo(rx, cy + S * 0.24, cx + S * 0.86, cy);
      ctx.closePath();
      ctx.fill();

      // Inner dark eldritch vertical pupil slit
      ctx.fillStyle = '#2e1065';
      ctx.beginPath();
      ctx.moveTo(cx + S * 0.52, cy);
      ctx.quadraticCurveTo(rx, cy - S * 0.08, cx - S * 0.14, cy);
      ctx.quadraticCurveTo(rx, cy + S * 0.08, cx + S * 0.52, cy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'robot': {
      // Twin angled silver sensor antennae with glowing cyan LED tips
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = S * 0.14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + S * 0.72, cy + side * S * 0.42);
        ctx.lineTo(cx + S * 1.56, cy + side * S * 0.64);
        ctx.stroke();

        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = S * 0.07;
        ctx.stroke();

        const tx = cx + S * 1.60;
        const ty = cy + side * S * 0.66;
        drawBakedGlow(ctx, tx, ty, S * 0.42, pal.glowMain, 0.9);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tx, ty, S * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Dark gunmetal inner mechanical chassis base
      drawSymFacet3D(
        ctx,
        [
          [1.20, 0, 0.42],
          [0.88, -0.78, 0.40],
          [-0.78, -0.88, 0.36],
          [-1.02, -0.46, 0.35],
          [-1.02, 0, 0.5],
        ],
        cx,
        cy,
        S,
        { base: pal.jointColor, light: '#334155', dark: '#080d16', metallic: 0.75 }
      );

      // Glowing cyan side cheek thruster vents
      for (const side of [-1, 1]) {
        const vx = cx + S * 0.04;
        const vy = cy + side * S * 0.96;
        drawBakedGlow(ctx, vx, vy, S * 0.44, pal.glowMain, 0.72);
        ctx.fillStyle = pal.glowMain;
        ctx.beginPath();
        ctx.roundRect(cx - S * 0.36, cy + side * S * 0.76 - S * 0.10, S * 0.80, S * 0.20, 3);
        ctx.fill();
      }

      // Machined silver-white titanium armor helmet panels
      drawSymFacet3D(
        ctx,
        [
          [1.16, 0, 0.84],
          [0.94, -0.56, 0.76],
          [0.24, -0.84, 0.74],
          [0.24, -0.26, 1.06],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      drawSymFacet3D(
        ctx,
        [
          [0.20, -0.26, 1.05],
          [0.20, -0.84, 0.74],
          [-0.74, -0.78, 0.64],
          [-0.88, -0.26, 0.94],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      drawFacet3D(
        ctx,
        [
          [1.22, 0, 0.86],
          [0.74, -0.26, 1.04],
          [0.24, -0.26, 1.10],
          [0.24, 0.26, 1.10],
          [0.74, 0.26, 1.04],
        ],
        cx,
        cy,
        S,
        armorMat
      );

      // Wide glowing cyan central reactor strip & crisp forward visor optics
      drawBakedGlow(ctx, cx - S * 0.20, cy, S * 0.82, pal.glowMain, 0.78);
      ctx.save();
      const coreGrad = ctx.createLinearGradient(cx, cy - S * 0.24, cx, cy + S * 0.24);
      coreGrad.addColorStop(0, pal.glowMain);
      coreGrad.addColorStop(0.5, '#ffffff');
      coreGrad.addColorStop(1, pal.glowMain);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.roundRect(cx - S * 0.90, cy - S * 0.22, S * 1.14, S * 0.44, 5);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      for (const side of [-1, 1]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx + S * 0.92, cy + side * S * 0.24);
        ctx.lineTo(cx + S * 0.62, cy + side * S * 0.60);
        ctx.lineTo(cx + S * 0.48, cy + side * S * 0.50);
        ctx.lineTo(cx + S * 0.74, cy + side * S * 0.20);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'dragon': {
      // Regal thick curved golden dragon horns
      drawCurvedHornPair(
        ctx,
        cx,
        cy,
        S,
        [
          [-0.08, 0.52, 0.26, 0.68],
          [0.42, 0.94, 0.21, 0.84],
          [0.98, 1.02, 0.15, 0.94],
          [1.52, 0.74, 0.05, 1.02],
        ],
        trimMat
      );
      // Secondary swept golden cheek horns
      drawSymFacet3D(
        ctx,
        [
          [-0.14, -0.74, 0.50],
          [-1.06, -1.16, 0.28],
          [-0.78, -0.44, 0.44],
        ],
        cx,
        cy,
        S,
        trimMat
      );

      // Bold sculpted crimson draconic snout & brow armor
      drawSymFacet3D(
        ctx,
        [
          [1.36, 0, 0.60],
          [0.72, -0.46, 0.70],
          [0.24, 0, 1.06],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      drawSymFacet3D(
        ctx,
        [
          [0.72, -0.46, 0.70],
          [-0.06, -0.88, 0.60],
          [-0.82, -0.58, 0.42],
          [-0.76, 0, 0.92],
          [0.24, 0, 1.06],
        ],
        cx,
        cy,
        S,
        armorMat
      );

      // Sculpted golden dorsal ridge & brow plates
      drawFacet3D(
        ctx,
        [
          [1.18, 0, 0.90],
          [0.32, -0.18, 1.14],
          [-0.68, 0, 0.96],
          [0.32, 0.18, 1.14],
        ],
        cx,
        cy,
        S,
        trimMat
      );
      drawSymFacet3D(
        ctx,
        [
          [0.72, -0.46, 0.84],
          [0.18, -0.80, 0.86],
          [-0.22, -0.64, 0.80],
          [0.32, -0.38, 0.94],
        ],
        cx,
        cy,
        S,
        trimMat
      );

      // Fierce glowing golden dragon eyes
      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.48,
        y: 0.44,
        len: 0.32,
        wid: 0.13,
        slant: -0.38,
        iris: pal.eyeMain,
        core: '#ffffff',
        glow: 0.75,
      });
      break;
    }

    case 'cyber': {
      // Razor forward carbon-black stealth mandibles with neon cyan edge highlight
      drawSymFacet3D(
        ctx,
        [
          [1.54, -0.28, 0.56],
          [0.74, -0.68, 0.68],
          [0.54, -0.36, 0.74],
        ],
        cx,
        cy,
        S,
        { ...armorMat, edgeColor: pal.glowMain, edgeAlpha: 0.85, edgeWidth: 1.5 }
      );

      // Sleek jet-carbon angular cybernetic viper skull
      drawSymFacet3D(
        ctx,
        [
          [1.26, 0, 0.60],
          [0.54, -0.68, 0.72],
          [-0.26, -0.88, 0.56],
          [-0.90, -0.48, 0.38],
          [-0.82, 0, 0.90],
          [0.24, 0, 1.06],
        ],
        cx,
        cy,
        S,
        { ...armorMat, edgeColor: '#3b4966', edgeAlpha: 0.45 }
      );

      // Electric-Cyan Forehead V-Chevron Circuitry
      drawBakedGlow(ctx, cx + S * 0.25, cy, S * 0.84, pal.glowMain, 0.52);
      ctx.save();
      ctx.strokeStyle = pal.glowMain;
      ctx.lineWidth = S * 0.14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + S * 0.94, cy - S * 0.30);
      ctx.lineTo(cx + S * 0.36, cy - S * 0.56);
      ctx.lineTo(cx - S * 0.34, cy - S * 0.24);
      ctx.lineTo(cx - S * 0.70, cy);
      ctx.lineTo(cx - S * 0.34, cy + S * 0.24);
      ctx.lineTo(cx + S * 0.36, cy + S * 0.56);
      ctx.lineTo(cx + S * 0.94, cy + S * 0.30);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = S * 0.045;
      ctx.stroke();
      ctx.restore();

      // Vivid Neon-Magenta Cyber Visor Eyes (bold twin neon magenta blades)
      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.34,
        y: 0.50,
        len: 0.44,
        wid: 0.16,
        slant: -0.44,
        iris: pal.glowAlt,
        core: '#ffffff',
        glow: 0.96,
      });
      break;
    }

    case 'phoenix': {
      // Blazing layered flame-plume crown & feathered cheek tufts
      drawBakedGlow(ctx, cx + S * 0.62, cy, S * 1.32, pal.glowMain, 0.62);
      // Forward central roaring flame crest
      drawFacet3D(
        ctx,
        [
          [1.82, 0, 0.65],
          [1.06, -0.34, 0.74],
          [0.44, 0, 1.02],
          [1.06, 0.34, 0.74],
        ],
        cx,
        cy,
        S,
        {
          base: '#ff5a1f',
          light: '#fde047',
          dark: '#9a1c1c',
          emissive: '#fb923c',
          emissiveAmt: 0.45,
          edgeColor: '#fef08a',
          edgeAlpha: 0.6,
        }
      );
      // Swept fiery side crown plumage blades
      for (const side of [-1, 1]) {
        drawFacet3D(
          ctx,
          [
            [0.52, side * 0.44, 0.72],
            [1.36, side * 0.86, 0.58],
            [0.64, side * 1.06, 0.46],
            [-0.24, side * 1.14, 0.40],
            [-0.86, side * 0.64, 0.32],
          ],
          cx,
          cy,
          S,
          {
            base: pal.armorBase,
            light: pal.armorLight,
            dark: pal.armorDark,
            emissive: pal.glowMain,
            emissiveAmt: 0.28,
            edgeColor: '#fef08a',
            edgeAlpha: 0.55,
          }
        );
      }

      // Sculpted avian-draconic fiery gold-orange head
      drawSymFacet3D(
        ctx,
        [
          [1.26, 0, 0.70],
          [0.54, -0.58, 0.76],
          [-0.24, -0.84, 0.54],
          [-0.88, -0.44, 0.40],
          [-0.80, 0, 0.94],
          [0.24, 0, 1.14],
        ],
        cx,
        cy,
        S,
        armorMat
      );

      // Luminous white-gold solar diamond forehead crest
      drawFacet3D(
        ctx,
        [
          [0.86, 0, 1.18],
          [0.22, -0.28, 1.14],
          [-0.42, 0, 1.06],
          [0.22, 0.28, 1.14],
        ],
        cx,
        cy,
        S,
        {
          base: '#fde047',
          light: '#ffffff',
          dark: '#f59e0b',
          emissive: '#fef08a',
          emissiveAmt: 0.52,
          edgeColor: '#ffffff',
          edgeAlpha: 0.78,
        }
      );

      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.46,
        y: 0.44,
        len: 0.30,
        wid: 0.13,
        slant: -0.38,
        iris: '#fde047',
        core: '#ffffff',
        socket: '#7c2d12',
        glow: 0.85,
      });
      break;
    }

    case 'frost': {
      // Jagged sculpted glacial quartz crystal horns (multiple crystal prisms!)
      for (const side of [-1, 1]) {
        drawCrystalShard(
          ctx,
          cx + S * 0.86,
          cy + side * S * 0.66,
          S * 0.84,
          S * 0.26,
          side * 0.28,
          '#7dd3fc',
          '#ffffff',
          '#0284c7'
        );
        drawCrystalShard(
          ctx,
          cx + S * 0.28,
          cy + side * S * 0.92,
          S * 0.68,
          S * 0.24,
          side * 0.78,
          '#38bdf8',
          '#ffffff',
          '#0369a1'
        );
        drawCrystalShard(
          ctx,
          cx - S * 0.34,
          cy + side * S * 0.88,
          S * 0.62,
          S * 0.22,
          side * 1.25,
          '#bae6fd',
          '#ffffff',
          '#0284c7'
        );
      }

      // Faceted translucent glacial crystal skull
      drawSymFacet3D(
        ctx,
        [
          [1.36, 0, 0.64],
          [0.58, -0.58, 0.76],
          [0.14, 0, 1.14],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      drawSymFacet3D(
        ctx,
        [
          [0.58, -0.58, 0.76],
          [-0.14, -0.90, 0.60],
          [-0.84, -0.52, 0.44],
          [-0.78, 0, 0.96],
          [0.14, 0, 1.14],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      drawFacet3D(
        ctx,
        [
          [0.88, 0, 1.16],
          [0.16, -0.30, 1.12],
          [-0.52, 0, 1.04],
          [0.16, 0.30, 1.12],
        ],
        cx,
        cy,
        S,
        {
          base: '#bae6fd',
          light: '#ffffff',
          dark: '#0ea5e9',
          gloss: 0.98,
          translucent: 0.62,
          edgeColor: '#ffffff',
          edgeAlpha: 0.88,
        }
      );

      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.48,
        y: 0.44,
        len: 0.30,
        wid: 0.12,
        slant: -0.35,
        iris: '#e0f2fe',
        core: '#ffffff',
        socket: '#082f49',
        glow: 0.82,
      });
      break;
    }

    case 'venom': {
      // Thick forked radioactive neon-lime toxic horns!
      drawCurvedHornPair(
        ctx,
        cx,
        cy,
        S,
        [
          [0.04, 0.52, 0.26, 0.66],
          [0.54, 0.96, 0.21, 0.82],
          [1.12, 1.02, 0.14, 0.92],
          [1.60, 0.66, 0.04, 0.98],
        ],
        {
          ...trimMat,
          metallic: 0.25,
          gloss: 0.88,
          emissive: pal.glowMain,
          emissiveAmt: 0.42,
        },
        pal.glowMain
      );

      // Matte dark charcoal-obsidian sculpted viper skull
      drawSymFacet3D(
        ctx,
        [
          [1.30, 0, 0.56],
          [0.58, -0.54, 0.70],
          [-0.14, -0.88, 0.54],
          [-0.86, -0.50, 0.38],
          [-0.78, 0, 0.90],
          [0.24, 0, 1.06],
        ],
        cx,
        cy,
        S,
        { ...armorMat, edgeColor: '#3f5243', edgeAlpha: 0.45 }
      );

      // Glowing acid-green toxic cheek veins & dorsal slit
      ctx.save();
      ctx.strokeStyle = pal.glowMain;
      ctx.lineWidth = S * 0.095;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + S * 0.96, cy + side * S * 0.22);
        ctx.lineTo(cx + S * 0.18, cy + side * S * 0.72);
        ctx.lineTo(cx - S * 0.64, cy + side * S * 0.58);
        ctx.stroke();
      }
      ctx.restore();

      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.46,
        y: 0.44,
        len: 0.34,
        wid: 0.13,
        slant: -0.44,
        iris: pal.eyeMain,
        core: '#ffffff',
        glow: 0.92,
      });
      break;
    }

    case 'storm': {
      // Sharp swept metallic storm-blade crest horns (angular lightning fins!)
      for (const side of [-1, 1]) {
        drawFacet3D(
          ctx,
          [
            [0.32, side * 0.44, 0.72],
            [1.46, side * 0.72, 0.76],
            [0.72, side * 1.02, 0.60],
            [-0.36, side * 0.98, 0.48],
            [-0.72, side * 0.54, 0.44],
          ],
          cx,
          cy,
          S,
          { ...armorMat, light: pal.trimLight, edgeColor: pal.glowMain, edgeAlpha: 0.78, edgeWidth: 1.3 }
        );
      }

      // Dark navy-steel faceted storm dragon-helm
      drawSymFacet3D(
        ctx,
        [
          [1.34, 0, 0.62],
          [0.56, -0.60, 0.74],
          [-0.18, -0.86, 0.56],
          [-0.86, -0.48, 0.40],
          [-0.80, 0, 0.94],
          [0.24, 0, 1.08],
        ],
        cx,
        cy,
        S,
        { ...armorMat, edgeColor: pal.glowAlt, edgeAlpha: 0.48 }
      );

      // High-voltage glowing electric-blue forehead channel
      drawBakedGlow(ctx, cx + S * 0.18, cy, S * 0.82, pal.glowMain, 0.65);
      ctx.save();
      ctx.strokeStyle = pal.glowMain;
      ctx.lineWidth = S * 0.12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + S * 0.98, cy);
      ctx.lineTo(cx + S * 0.42, cy - S * 0.20);
      ctx.lineTo(cx + S * 0.06, cy + S * 0.18);
      ctx.lineTo(cx - S * 0.70, cy);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = S * 0.045;
      ctx.stroke();
      ctx.restore();

      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.46,
        y: 0.46,
        len: 0.34,
        wid: 0.12,
        slant: -0.42,
        iris: pal.glowMain,
        core: '#ffffff',
        glow: 0.9,
      });
      break;
    }

    case 'phantom': {
      // Lush ethereal swirling violet ghostly mist halo behind spectral skull
      drawBakedGlow(ctx, cx - S * 0.1, cy, S * 1.95, pal.glowMain, 0.68);
      for (const side of [-1, 1]) {
        ctx.save();
        const mistGrad = ctx.createRadialGradient(
          cx - S * 0.35,
          cy + side * S * 0.88,
          S * 0.08,
          cx - S * 0.45,
          cy + side * S * 0.95,
          S * 1.15
        );
        mistGrad.addColorStop(0, withAlpha(pal.glowAlt, 0.68));
        mistGrad.addColorStop(0.45, withAlpha(pal.glowMain, 0.44));
        mistGrad.addColorStop(1, withAlpha(pal.glowMain, 0));
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.ellipse(cx - S * 0.42, cy + side * S * 0.92, S * 1.08, S * 0.56, side * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Luminous crystalline pale-lavender spectral wraith skull
      const ghostMat: FacetMat = {
        base: '#d8b4fe',
        light: '#ffffff',
        dark: '#5b21b6',
        gloss: 0.88,
        translucent: 0.62,
        emissive: pal.glowAlt,
        emissiveAmt: 0.26,
        edgeColor: '#ffffff',
        edgeAlpha: 0.72,
      };
      drawSymFacet3D(
        ctx,
        [
          [1.36, 0, 0.74],
          [0.56, -0.60, 0.84],
          [-0.22, -0.84, 0.64],
          [-0.88, -0.46, 0.36],
          [-0.80, 0, 0.90],
          [0.24, 0, 1.16],
        ],
        cx,
        cy,
        S,
        ghostMat
      );

      // Eerie recessed dark-violet hollow spectral eye sockets with glowing violet cores
      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.36,
        y: 0.42,
        len: 0.34,
        wid: 0.16,
        slant: -0.34,
        iris: '#4c1d95',
        core: '#ffffff',
        socket: '#180430',
        glow: 0.72,
      });
      break;
    }

    case 'vampire': {
      // Dramatic scalloped crimson-membraned bat-wing ears with obsidian outer bone ribs!
      for (const side of [-1, 1]) {
        drawFacet3D(
          ctx,
          [
            [0.32, side * 0.54, 0.60],
            [0.84, side * 1.78, 0.66],
            [0.02, side * 1.62, 0.48],
            [-0.56, side * 1.38, 0.36],
            [-0.64, side * 0.52, 0.42],
          ],
          cx,
          cy,
          S,
          {
            base: pal.trimBase,
            light: pal.trimLight,
            dark: pal.trimDark,
            gloss: 0.58,
            edgeColor: '#12080c',
            edgeAlpha: 0.85,
            edgeWidth: 1.5,
          }
        );
        // Obsidian leading-edge bat-wing bone strut
        drawFacet3D(
          ctx,
          [
            [0.38, side * 0.50, 0.78],
            [0.92, side * 1.84, 0.76],
            [0.60, side * 1.72, 0.70],
            [0.14, side * 0.56, 0.72],
          ],
          cx,
          cy,
          S,
          armorMat
        );
      }

      // Dark obsidian rear gothic head shell
      drawSymFacet3D(
        ctx,
        [
          [1.26, 0, 0.54],
          [0.54, -0.64, 0.70],
          [-0.22, -0.84, 0.56],
          [-0.88, -0.44, 0.38],
          [-0.80, 0, 0.88],
          [0.24, 0, 1.04],
        ],
        cx,
        cy,
        S,
        armorMat
      );

      // Iconic high-contrast pale-alabaster gothic vampire facial crest
      drawSymFacet3D(
        ctx,
        [
          [1.10, 0, 0.78],
          [0.54, -0.54, 0.88],
          [-0.14, -0.66, 0.80],
          [-0.44, -0.18, 0.94],
          [0.44, 0, 1.08],
        ],
        cx,
        cy,
        S,
        {
          base: '#e2e8f0',
          light: '#ffffff',
          dark: '#94a3b8',
          gloss: 0.66,
          edgeColor: '#1e1b24',
          edgeAlpha: 0.45,
        }
      );

      // Twin razor-sharp white vampire fangs cleanly protruding at snout!
      for (const side of [-1, 1]) {
        drawFacet3D(
          ctx,
          [
            [1.04, side * 0.25, 0.74],
            [1.56, side * 0.18, 0.62],
            [0.98, side * 0.06, 0.80],
          ],
          cx,
          cy,
          S,
          { base: '#ffffff', light: '#ffffff', dark: '#cbd5e1', gloss: 0.92 }
        );
      }

      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.36,
        y: 0.44,
        len: 0.30,
        wid: 0.13,
        slant: -0.4,
        iris: pal.eyeMain,
        core: '#ffffff',
        glow: 0.88,
      });
      break;
    }

    case 'chrono': {
      // Ornate curved antique-gold caliper horns framing the crown clock dial
      drawCurvedHornPair(
        ctx,
        cx,
        cy,
        S,
        [
          [-0.10, 0.58, 0.25, 0.68],
          [0.52, 1.02, 0.21, 0.84],
          [1.16, 0.96, 0.14, 0.94],
          [1.64, 0.56, 0.04, 1.0],
        ],
        trimMat,
        pal.glowMain
      );

      // Ornate antique gold mechanical head bezel
      drawSymFacet3D(
        ctx,
        [
          [1.30, 0, 0.60],
          [0.66, -0.72, 0.74],
          [-0.24, -0.88, 0.60],
          [-0.88, -0.46, 0.42],
          [-0.80, 0, 0.90],
          [0.24, 0, 1.04],
        ],
        cx,
        cy,
        S,
        trimMat
      );

      // Embedded miniature golden clock dial dead-center on the crown!
      const clockX = cx + S * 0.18;
      const clockR = S * 0.50;
      drawBakedGlow(ctx, clockX, cy, clockR * 1.75, pal.glowMain, 0.54);

      ctx.save();
      ctx.fillStyle = pal.trimDark;
      ctx.beginPath();
      ctx.arc(clockX, cy, clockR * 1.18, 0, Math.PI * 2);
      ctx.fill();

      const faceGrad = ctx.createRadialGradient(
        clockX - clockR * 0.25,
        cy - clockR * 0.25,
        1,
        clockX,
        cy,
        clockR
      );
      faceGrad.addColorStop(0, '#fffdf5');
      faceGrad.addColorStop(0.75, '#fef3c7');
      faceGrad.addColorStop(1, '#d97706');
      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.arc(clockX, cy, clockR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.trimLight;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.strokeStyle = '#1c140d';
      ctx.lineWidth = 1.5;
      for (let h = 0; h < 12; h++) {
        const a = (h / 12) * Math.PI * 2;
        const r0 = h % 3 === 0 ? clockR * 0.64 : clockR * 0.78;
        ctx.beginPath();
        ctx.moveTo(clockX + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(clockX + Math.cos(a) * (clockR * 0.92), cy + Math.sin(a) * (clockR * 0.92));
        ctx.stroke();
      }
      ctx.fillStyle = '#1c140d';
      ctx.beginPath();
      ctx.arc(clockX, cy, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'ninja': {
      // Swept flowing crimson shinobi scarf-crest blades flaring dynamically from cheeks
      for (const side of [-1, 1]) {
        drawFacet3D(
          ctx,
          [
            [0.34, side * 0.54, 0.62],
            [-0.12, side * 1.72, 0.56],
            [-0.74, side * 1.38, 0.36],
            [-0.50, side * 0.46, 0.48],
          ],
          cx,
          cy,
          S,
          { ...trimMat, metallic: 0.22, gloss: 0.48 }
        );
      }

      // Razor-sharp minimalist origami-faceted matte-black shinobi cowl head
      drawSymFacet3D(
        ctx,
        [
          [1.42, 0, 0.58],
          [0.60, -0.54, 0.70],
          [-0.18, -0.84, 0.56],
          [-0.88, -0.44, 0.38],
          [-0.80, 0, 0.92],
          [0.24, 0, 1.08],
        ],
        cx,
        cy,
        S,
        { ...armorMat, edgeColor: '#475569', edgeAlpha: 0.44 }
      );
      // Crimson shinobi crest diamond emblem on forehead
      drawFacet3D(
        ctx,
        [
          [0.98, 0, 0.98],
          [0.56, -0.20, 1.00],
          [0.24, 0, 1.14],
          [0.56, 0.20, 1.00],
        ],
        cx,
        cy,
        S,
        trimMat
      );

      // Sharp glowing crimson shinobi slit eyes
      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.46,
        y: 0.44,
        len: 0.38,
        wid: 0.095,
        slant: -0.48,
        iris: pal.eyeMain,
        core: '#ffffff',
        glow: 0.88,
      });
      break;
    }

    case 'crystal': {
      const roseMat: FacetMat = {
        base: pal.glowMain,
        light: '#fdf2f8',
        dark: '#9d174d',
        gloss: 0.98,
        translucent: 0.58,
        edgeColor: '#ffffff',
        edgeAlpha: 0.84,
      };
      const cyanMat: FacetMat = {
        base: pal.trimBase,
        light: '#ffffff',
        dark: '#0369a1',
        gloss: 0.98,
        translucent: 0.6,
        edgeColor: '#ffffff',
        edgeAlpha: 0.86,
      };
      const violetMat: FacetMat = {
        base: pal.armorBase,
        light: '#f5d0fe',
        dark: pal.armorDark,
        gloss: 0.96,
        translucent: 0.55,
        edgeColor: '#ffffff',
        edgeAlpha: 0.82,
      };

      // Chunky prismatic gemstone head cluster
      drawFacet3D(
        ctx,
        [
          [1.56, 0, 0.68],
          [0.88, -0.38, 0.78],
          [0.44, 0, 1.08],
          [0.88, 0.38, 0.78],
        ],
        cx,
        cy,
        S,
        cyanMat
      );
      drawSymFacet3D(
        ctx,
        [
          [0.88, -0.38, 0.78],
          [0.22, -1.04, 0.64],
          [-0.26, -0.66, 0.74],
          [0.44, 0, 1.08],
        ],
        cx,
        cy,
        S,
        roseMat
      );
      drawSymFacet3D(
        ctx,
        [
          [-0.26, -0.66, 0.74],
          [-0.94, -0.84, 0.46],
          [-0.90, -0.22, 0.66],
          [-0.38, 0, 1.00],
        ],
        cx,
        cy,
        S,
        violetMat
      );
      drawFacet3D(
        ctx,
        [
          [0.68, 0, 1.20],
          [0.04, -0.42, 1.08],
          [-0.62, 0, 0.98],
          [0.04, 0.42, 1.08],
        ],
        cx,
        cy,
        S,
        cyanMat
      );

      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.48,
        y: 0.44,
        len: 0.26,
        wid: 0.13,
        slant: -0.32,
        iris: '#e0f2fe',
        core: '#ffffff',
        socket: '#4c1d95',
        glow: 0.85,
      });
      break;
    }

    case 'alien': {
      // Bold curved neon-lime alien horns/antennae
      drawCurvedHornPair(
        ctx,
        cx,
        cy,
        S,
        [
          [0.06, 0.56, 0.28, 0.66],
          [0.56, 1.04, 0.22, 0.82],
          [1.16, 1.10, 0.15, 0.92],
          [1.64, 0.76, 0.06, 0.96],
        ],
        {
          ...trimMat,
          metallic: 0.18,
          gloss: 0.90,
          emissive: pal.glowMain,
          emissiveAmt: 0.28,
        },
        pal.glowMain
      );

      // Sculpted bright neon-lime organic outer jaw/head armor
      drawSymFacet3D(
        ctx,
        [
          [1.30, 0, 0.60],
          [0.68, -0.62, 0.74],
          [-0.14, -0.88, 0.60],
          [-0.82, -0.50, 0.44],
          [-0.76, 0, 0.86],
          [0.24, 0, 1.04],
        ],
        cx,
        cy,
        S,
        {
          base: pal.trimBase,
          light: pal.trimLight,
          dark: pal.trimDark,
          gloss: 0.88,
          edgeColor: pal.trimLight,
          edgeAlpha: 0.45,
        }
      );

      // Glossy deep-purple domed extraterrestrial cranium
      drawSymFacet3D(
        ctx,
        [
          [0.78, 0, 1.08],
          [0.24, -0.48, 0.98],
          [-0.48, -0.52, 0.86],
          [-0.82, 0, 0.96],
        ],
        cx,
        cy,
        S,
        {
          ...armorMat,
          gloss: 0.94,
          edgeColor: pal.armorLight,
          edgeAlpha: 0.48,
        }
      );

      // Large glowing alien compound eyes
      drawPredatorEyes(ctx, cx, cy, S, {
        x: 0.48,
        y: 0.48,
        len: 0.34,
        wid: 0.17,
        slant: -0.36,
        iris: '#d9f99d',
        core: '#ffffff',
        socket: '#1c0938',
        glow: 0.88,
      });
      break;
    }
  }

  return canvas;
}

// ============================================================================
// 5. ARTICULATED 3D BODY ARMOR PLATE BAKERS (DIVERSIFIED NON-CLONE SILHOUETTES!)
// ============================================================================

function bakeBodyPlate(
  arch: SnakeArchetype,
  pal: ArchetypePalette,
  variant: 0 | 1
): CanvasLike | null {
  const canvas = createCanvas(PLATE_CANVAS_SIZE, PLATE_CANVAS_SIZE);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = PLATE_CX;
  const cy = PLATE_CY;
  const S = PLATE_UNIT;

  const armorMat: FacetMat = {
    base: pal.armorBase,
    light: pal.armorLight,
    dark: pal.armorDark,
    spec: pal.armorSpec,
    metallic: arch === 'robot' || arch === 'chrono' || arch === 'storm' ? 0.74 : arch === 'angel' ? 0.34 : 0.26,
    gloss: arch === 'crystal' || arch === 'frost' || arch === 'alien' ? 0.9 : arch === 'ninja' || arch === 'venom' ? 0.32 : 0.64,
    translucent: arch === 'crystal' || arch === 'frost' ? 0.46 : 0,
    edgeColor:
      arch === 'frost' || arch === 'crystal'
        ? '#ffffff'
        : arch === 'angel'
          ? pal.trimBase
          : shadeHex(pal.armorLight, 0.14),
    edgeAlpha: arch === 'frost' || arch === 'crystal' ? 0.60 : 0.26,
    edgeWidth: 1.05,
  };

  const trimMat: FacetMat = {
    base: pal.trimBase,
    light: pal.trimLight,
    dark: pal.trimDark,
    metallic: 0.84,
    gloss: 0.84,
    edgeColor: pal.trimLight,
    edgeAlpha: 0.45,
    edgeWidth: 0.95,
  };

  switch (arch) {
    case 'angel': {
      // Graceful swept golden shoulder-winglet trim (only subtle flare on variant 0 — sleek pearl feather contour!)
      if (variant === 0) {
        drawSymFacet3D(
          ctx,
          [
            [0.34, -0.82, 0.56],
            [-0.44, -1.36, 0.42],
            [-0.98, -0.96, 0.24],
            [-0.48, -0.70, 0.48],
          ],
          cx,
          cy,
          S,
          trimMat
        );
      }

      // Chunky pearlescent white layered chevron armor plate
      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.02,
        midX: 0.18,
        rearTipX: -1.28,
        wingRearX: -0.78,
        shoulderW: 1.08,
        frontW: 0.78,
        ridgeH: 1.06,
        shoulderH: 0.62,
        mat: armorMat,
        ridgeHighlight: '#ffffff',
        ridgeHighlightWidth: 1.8,
        outerRimColor: pal.trimBase,
      });

      // Gold celestial chevron edge border along rear lip
      drawSymFacet3D(
        ctx,
        [
          [0.18, -0.96, 0.64],
          [-0.78, -0.78, 0.42],
          [-1.24, 0, 0.74],
          [-1.02, 0, 0.88],
          [-0.64, -0.66, 0.58],
        ],
        cx,
        cy,
        S,
        trimMat
      );
      break;
    }

    case 'devil': {
      // Bold spaced crimson demon flank barbs ONLY on variant 0 (clean obsidian armor on variant 1!)
      if (variant === 0) {
        drawSymFacet3D(
          ctx,
          [
            [0.42, -0.76, 0.54],
            [-0.46, -1.64, 0.42],
            [-1.02, -0.96, 0.24],
            [-0.46, -0.64, 0.46],
          ],
          cx,
          cy,
          S,
          { ...trimMat, emissive: pal.glowMain, emissiveAmt: 0.26 }
        );
      }

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.02,
        midX: 0.16,
        rearTipX: -1.30,
        wingRearX: -0.80,
        shoulderW: 1.06,
        frontW: 0.78,
        ridgeH: 1.08,
        shoulderH: 0.58,
        mat: { ...armorMat, edgeColor: '#565664', edgeAlpha: 0.38 },
        ridgeHighlight: withAlpha(pal.trimBase, 0.62),
        ridgeHighlightWidth: 1.5,
      });
      break;
    }

    case 'blackhole': {
      // Floating detached glowing violet shards (asymmetric rhythm across A/B!)
      const shardY = variant === 0 ? 1.62 : 1.38;
      const shardX = variant === 0 ? -0.18 : 0.26;
      for (const side of [-1, 1]) {
        if (variant === 1 && side === 1) continue; // organic asymmetric floating shard drift
        drawBakedGlow(ctx, cx + shardX * S, cy + side * shardY * S, S * 0.48, pal.glowMain, 0.52);
        drawCrystalShard(
          ctx,
          cx + shardX * S,
          cy + side * shardY * S,
          S * (variant === 0 ? 0.50 : 0.38),
          S * 0.16,
          side * (variant === 0 ? 0.48 : -0.32),
          pal.trimBase,
          pal.trimLight,
          pal.trimDark
        );
      }

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.00,
        midX: 0.18,
        rearTipX: -1.28,
        wingRearX: -0.80,
        shoulderW: 1.06,
        frontW: 0.78,
        ridgeH: 1.04,
        shoulderH: 0.56,
        mat: { ...armorMat, edgeColor: pal.trimBase, edgeAlpha: 0.52 },
        ridgeHighlight: withAlpha(pal.trimLight, 0.58),
        ridgeHighlightWidth: 1.4,
      });

      drawBakedGlow(ctx, cx - S * 0.24, cy, S * 0.52, pal.glowMain, 0.42);
      break;
    }

    case 'robot': {
      // Dark mechanical hydraulic inner link collar
      drawSymFacet3D(
        ctx,
        [
          [0.98, 0, 0.44],
          [0.98, -0.78, 0.36],
          [-1.22, -0.74, 0.32],
          [-1.22, 0, 0.42],
        ],
        cx,
        cy,
        S,
        { base: pal.jointColor, light: '#334155', dark: '#080d16', metallic: 0.78 }
      );

      if (variant === 0) {
        drawSymFacet3D(
          ctx,
          [
            [0.42, -0.84, 0.58],
            [0.28, -1.30, 0.48],
            [-0.48, -1.22, 0.40],
            [-0.58, -0.82, 0.48],
          ],
          cx,
          cy,
          S,
          { ...armorMat, base: shadeHex(pal.armorBase, -0.14) }
        );
      }

      // Machined interlocking brushed silver-white mechanical armor block
      ctx.save();
      ctx.shadowColor = 'rgba(2, 6, 14, 0.78)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetX = -4;
      ctx.fillStyle = 'rgba(4, 8, 16, 0.52)';
      ctx.beginPath();
      ctx.roundRect(cx - S * 0.84, cy - S * 1.08, S * 1.68, S * 2.16, 7);
      ctx.fill();
      ctx.restore();

      drawSymFacet3D(
        ctx,
        [
          [0.84, -0.32, 1.04],
          [0.72, -1.04, 0.70],
          [0.12, -1.12, 0.64],
          [-0.76, -1.00, 0.58],
          [-0.84, -0.32, 0.96],
        ],
        cx,
        cy,
        S,
        armorMat
      );
      drawSymFacet3D(
        ctx,
        [
          [-0.76, -1.00, 0.58],
          [-0.98, -0.80, 0.36],
          [-1.00, -0.28, 0.60],
          [-0.84, -0.32, 0.96],
        ],
        cx,
        cy,
        S,
        { ...armorMat, base: pal.armorDark }
      );

      // BOLD WIDE LUMINOUS CYAN LED CORE BAR running down center spine!
      drawBakedGlow(ctx, cx, cy, S * 0.88, pal.glowMain, 0.64);
      ctx.save();
      const ledGrad = ctx.createLinearGradient(cx, cy - S * 0.30, cx, cy + S * 0.30);
      ledGrad.addColorStop(0, pal.glowMain);
      ledGrad.addColorStop(0.5, '#ffffff');
      ledGrad.addColorStop(1, pal.glowMain);
      ctx.fillStyle = ledGrad;
      ctx.beginPath();
      ctx.roundRect(cx - S * 0.84, cy - S * 0.28, S * 1.64, S * 0.56, 5);
      ctx.fill();
      ctx.strokeStyle = withAlpha('#ffffff', 0.9);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'dragon': {
      // Sculpted metallic gold scale shoulder crests (prominent on variant 0, tucked on variant 1)
      if (variant === 0) {
        drawSymFacet3D(
          ctx,
          [
            [0.34, -0.78, 0.56],
            [-0.36, -1.48, 0.44],
            [-0.96, -0.88, 0.26],
            [-0.44, -0.64, 0.50],
          ],
          cx,
          cy,
          S,
          trimMat
        );
      }

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.04,
        midX: 0.18,
        rearTipX: -1.32,
        wingRearX: -0.82,
        shoulderW: 1.08,
        frontW: 0.78,
        ridgeH: 1.08,
        shoulderH: 0.62,
        mat: armorMat,
        ridgeHighlight: withAlpha(pal.trimLight, 0.72),
        ridgeHighlightWidth: 1.5,
      });

      // Raised golden dragon dorsal scale ridge
      drawFacet3D(
        ctx,
        [
          [0.42, 0, 1.14],
          [-0.14, -0.24, 1.08],
          [-0.90, 0, 0.96],
          [-0.14, 0.24, 1.08],
        ],
        cx,
        cy,
        S,
        trimMat
      );
      break;
    }

    case 'cyber': {
      const activeNeon = variant === 0 ? pal.glowMain : pal.glowAlt;
      const secNeon = variant === 0 ? pal.glowAlt : pal.glowMain;

      // Swept neon cyber blade accent on flank shoulders
      drawSymFacet3D(
        ctx,
        [
          [0.34, -0.80, 0.54],
          [-0.46, -1.42, 0.38],
          [-0.94, -0.98, 0.26],
          [-0.46, -0.68, 0.44],
        ],
        cx,
        cy,
        S,
        {
          base: activeNeon,
          light: '#ffffff',
          dark: shadeHex(activeNeon, -0.45),
          emissive: activeNeon,
          emissiveAmt: 0.52,
        }
      );

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.02,
        midX: 0.18,
        rearTipX: -1.28,
        wingRearX: -0.80,
        shoulderW: 1.06,
        frontW: 0.78,
        ridgeH: 1.04,
        shoulderH: 0.58,
        mat: { ...armorMat, edgeColor: activeNeon, edgeAlpha: 0.55 },
      });

      // High-contrast glowing cyan & magenta geometric circuitry inlaid in jet-black carbon
      drawBakedGlow(ctx, cx - S * 0.14, cy, S * 0.74, activeNeon, 0.42);
      ctx.save();
      ctx.strokeStyle = activeNeon;
      ctx.lineWidth = S * 0.12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + S * 0.38, cy - S * 0.74);
      ctx.lineTo(cx - S * 0.34, cy - S * 0.52);
      ctx.lineTo(cx - S * 0.84, cy);
      ctx.lineTo(cx - S * 0.34, cy + S * 0.52);
      ctx.lineTo(cx + S * 0.38, cy + S * 0.74);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = S * 0.04;
      ctx.stroke();

      ctx.fillStyle = secNeon;
      ctx.beginPath();
      ctx.moveTo(cx + S * 0.50, cy);
      ctx.lineTo(cx + S * 0.10, cy - S * 0.22);
      ctx.lineTo(cx - S * 0.30, cy);
      ctx.lineTo(cx + S * 0.10, cy + S * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'phoenix': {
      // Sweeping layered flame-feather plumes (rounded organic plumage silhouette!)
      const plumeSpan = variant === 0 ? 1.62 : 1.34;
      drawSymFacet3D(
        ctx,
        [
          [0.44, -0.68, 0.62],
          [-0.36, -plumeSpan, 0.44],
          [-1.24, -1.06, 0.24],
          [-0.58, -0.52, 0.48],
        ],
        cx,
        cy,
        S,
        {
          base: '#ea580c',
          light: '#fde047',
          dark: '#9a1c1c',
          emissive: pal.glowMain,
          emissiveAmt: 0.28,
          edgeColor: '#fef08a',
          edgeAlpha: 0.54,
        }
      );

      // Sweeping molten-gold & fiery-orange feathered chevron plate
      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.04,
        midX: 0.20,
        rearTipX: -1.40,
        wingRearX: -0.88,
        shoulderW: 1.08,
        frontW: 0.74,
        ridgeH: 1.08,
        shoulderH: 0.58,
        mat: {
          ...armorMat,
          emissive: pal.glowMain,
          emissiveAmt: 0.22,
          edgeColor: '#fef08a',
          edgeAlpha: 0.52,
        },
        ridgeHighlight: '#fffbeb',
        ridgeHighlightWidth: 2.0,
      });

      // Glowing golden feather spine
      drawFacet3D(
        ctx,
        [
          [0.52, 0, 1.14],
          [-0.08, -0.30, 1.06],
          [-0.98, 0, 0.96],
          [-0.08, 0.30, 1.06],
        ],
        cx,
        cy,
        S,
        { base: '#fde047', light: '#ffffff', dark: '#f97316', emissive: '#fef08a', emissiveAmt: 0.42 }
      );
      if (variant === 0) {
        for (const side of [-1, 1]) {
          drawBakedGlow(ctx, cx - S * 0.22, cy + side * S * 1.66, S * 0.34, '#ff6b1a', 0.72);
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(cx - S * 0.22, cy + side * S * 1.66, S * 0.09, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'frost': {
      // Chunky protruding jagged glacial ice crystal spikes on alternating flanks
      if (variant === 0) {
        for (const side of [-1, 1]) {
          drawCrystalShard(
            ctx,
            cx - S * 0.16,
            cy + side * S * 1.12,
            S * 0.86,
            S * 0.26,
            side * 2.22,
            '#7dd3fc',
            '#ffffff',
            '#0284c7'
          );
        }
      } else {
        for (const side of [-1, 1]) {
          drawCrystalShard(
            ctx,
            cx + S * 0.08,
            cy + side * S * 0.98,
            S * 0.58,
            S * 0.20,
            side * 2.48,
            '#38bdf8',
            '#ffffff',
            '#0369a1'
          );
        }
      }

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.02,
        midX: 0.18,
        rearTipX: -1.32,
        wingRearX: -0.82,
        shoulderW: 1.08,
        frontW: 0.78,
        ridgeH: 1.12,
        shoulderH: 0.60,
        mat: armorMat,
        ridgeHighlight: '#ffffff',
        ridgeHighlightWidth: 1.8,
      });

      // Sparkling translucent glacial prism core
      drawFacet3D(
        ctx,
        [
          [0.56, 0, 1.16],
          [-0.08, -0.40, 1.06],
          [-0.96, 0, 0.96],
          [-0.08, 0.40, 1.06],
        ],
        cx,
        cy,
        S,
        {
          base: '#bae6fd',
          light: '#ffffff',
          dark: '#0ea5e9',
          gloss: 0.98,
          translucent: 0.62,
          edgeColor: '#ffffff',
          edgeAlpha: 0.88,
        }
      );
      break;
    }

    case 'venom': {
      // Razor-bright radioactive acid-lime flank spikes (large spaced spikes on variant 0!)
      if (variant === 0) {
        drawSymFacet3D(
          ctx,
          [
            [0.38, -0.76, 0.52],
            [-0.44, -1.68, 0.42],
            [-1.02, -0.96, 0.24],
            [-0.42, -0.62, 0.46],
          ],
          cx,
          cy,
          S,
          { ...trimMat, emissive: pal.glowMain, emissiveAmt: 0.45 }
        );
        for (const side of [-1, 1]) {
          drawBakedGlow(ctx, cx - S * 0.42, cy + side * S * 1.48, S * 0.52, pal.glowMain, 0.56);
        }
      }

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.02,
        midX: 0.16,
        rearTipX: -1.30,
        wingRearX: -0.80,
        shoulderW: 1.06,
        frontW: 0.78,
        ridgeH: 1.04,
        shoulderH: 0.56,
        mat: { ...armorMat, edgeColor: pal.glowMain, edgeAlpha: 0.48 },
      });

      // Glowing radioactive acid-lime chevron border vein
      ctx.save();
      ctx.strokeStyle = pal.glowMain;
      ctx.lineWidth = S * 0.08;
      ctx.beginPath();
      ctx.moveTo(cx + S * 0.14, cy - S * 0.94);
      ctx.lineTo(cx - S * 0.74, cy - S * 0.72);
      ctx.lineTo(cx - S * 1.20, cy);
      ctx.lineTo(cx - S * 0.74, cy + S * 0.72);
      ctx.lineTo(cx + S * 0.14, cy + S * 0.94);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'storm': {
      if (variant === 0) {
        drawSymFacet3D(
          ctx,
          [
            [0.32, -0.82, 0.54],
            [-0.48, -1.42, 0.40],
            [-0.94, -0.92, 0.25],
          ],
          cx,
          cy,
          S,
          { ...armorMat, edgeColor: pal.glowMain, edgeAlpha: 0.8 }
        );
      }

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.02,
        midX: 0.16,
        rearTipX: -1.28,
        wingRearX: -0.80,
        shoulderW: 1.08,
        frontW: 0.78,
        ridgeH: 1.04,
        shoulderH: 0.60,
        mat: { ...armorMat, edgeColor: pal.glowAlt, edgeAlpha: 0.48 },
      });

      // High-energy glowing electric-blue dorsal spine core
      drawBakedGlow(ctx, cx - S * 0.10, cy, S * 0.82, pal.glowMain, 0.72);
      ctx.save();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(cx + S * 0.54, cy);
      ctx.lineTo(cx - S * 0.08, cy - S * 0.24);
      ctx.lineTo(cx - S * 0.76, cy);
      ctx.lineTo(cx - S * 0.08, cy + S * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'phantom': {
      // Lush billowing translucent spectral purple ghostly flame wisps!
      const wispW = variant === 0 ? 1.85 : 1.55;
      drawBakedGlow(ctx, cx - S * 0.14, cy, S * 1.68, pal.glowMain, 0.58);
      for (const side of [-1, 1]) {
        ctx.save();
        const g = ctx.createRadialGradient(
          cx - S * 0.24,
          cy + side * S * 1.06,
          S * 0.06,
          cx - S * 0.42,
          cy + side * S * 1.12,
          S * wispW * 0.72
        );
        g.addColorStop(0, withAlpha(pal.glowAlt, 0.68));
        g.addColorStop(0.45, withAlpha(pal.glowMain, 0.45));
        g.addColorStop(1, withAlpha(pal.glowMain, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(
          cx - S * 0.36,
          cy + side * S * 1.08,
          S * 1.08,
          S * 0.64,
          side * 0.36,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.00,
        midX: 0.16,
        rearTipX: -1.28,
        wingRearX: -0.78,
        shoulderW: 1.00,
        frontW: 0.74,
        ridgeH: 1.02,
        shoulderH: 0.54,
        mat: { ...armorMat, edgeColor: pal.glowAlt, edgeAlpha: 0.5 },
        ridgeHighlight: withAlpha(pal.glowAlt, 0.72),
      });
      break;
    }

    case 'vampire': {
      // Dramatic scalloped crimson bat-fin wing spikes spaced cleanly on variant 0!
      if (variant === 0) {
        drawSymFacet3D(
          ctx,
          [
            [0.44, -0.76, 0.54],
            [-0.18, -1.78, 0.46],
            [-1.02, -1.24, 0.25],
            [-0.56, -0.64, 0.44],
          ],
          cx,
          cy,
          S,
          { ...trimMat, metallic: 0.24, gloss: 0.62 }
        );
      }

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.02,
        midX: 0.16,
        rearTipX: -1.30,
        wingRearX: -0.80,
        shoulderW: 1.06,
        frontW: 0.78,
        ridgeH: 1.06,
        shoulderH: 0.58,
        mat: { ...armorMat, edgeColor: pal.trimBase, edgeAlpha: 0.42 },
        ridgeHighlight: withAlpha(pal.trimLight, 0.56),
      });
      break;
    }

    case 'chrono': {
      // Spaced ornate golden clockwork gears & arcane time rings (asymmetric luxury!)
      if (variant === 0) {
        drawGearMotif(ctx, cx - S * 0.16, cy - S * 1.28, S * 0.52, 8, pal, 0.2);
        drawGearMotif(ctx, cx - S * 0.28, cy + S * 1.24, S * 0.40, 7, pal, 0.55);
      } else {
        drawGearMotif(ctx, cx + S * 0.10, cy + S * 1.28, S * 0.48, 8, pal, 0.35);
        // Subtle glowing arcane golden halo ring on opposite side
        ctx.save();
        ctx.strokeStyle = withAlpha(pal.glowMain, 0.78);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx - S * 0.18, cy - S * 1.16, S * 0.32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.00,
        midX: 0.18,
        rearTipX: -1.26,
        wingRearX: -0.78,
        shoulderW: 1.02,
        frontW: 0.76,
        ridgeH: 1.02,
        shoulderH: 0.58,
        mat: { ...armorMat, edgeColor: pal.trimBase, edgeAlpha: 0.72, edgeWidth: 1.45 },
        ridgeHighlight: pal.trimLight,
        ridgeHighlightWidth: 1.6,
      });

      // Ornate gold time-ring inlay on dorsal plate
      ctx.save();
      ctx.strokeStyle = pal.trimBase;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx - S * 0.08, cy, S * 0.30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = pal.trimLight;
      ctx.beginPath();
      ctx.arc(cx - S * 0.08, cy, S * 0.10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'ninja': {
      // Clean minimalist matte stealth lamellar plate (ZERO jagged flank clutter!)
      drawChevronPlateMesh(ctx, cx, cy, S, {
        frontX: 1.02,
        midX: 0.18,
        rearTipX: -1.30,
        wingRearX: -0.82,
        shoulderW: 1.06,
        frontW: 0.78,
        ridgeH: 1.04,
        shoulderH: 0.58,
        mat: { ...armorMat, edgeColor: '#475569', edgeAlpha: 0.42 },
      });

      // Bold crimson shinobi cloth-wrap diagonal sash on variant 0, sharp crimson chevron trim on variant 1
      if (variant === 0) {
        drawFacet3D(
          ctx,
          [
            [0.64, -0.78, 0.74],
            [0.24, -1.04, 0.62],
            [-0.78, 0.78, 0.56],
            [-0.36, 1.02, 0.68],
          ],
          cx,
          cy,
          S,
          { ...trimMat, metallic: 0.22, gloss: 0.48 }
        );
      } else {
        drawSymFacet3D(
          ctx,
          [
            [-0.44, -0.84, 0.56],
            [-0.86, -0.74, 0.42],
            [-1.26, 0, 0.70],
            [-0.98, 0, 0.84],
          ],
          cx,
          cy,
          S,
          { ...trimMat, metallic: 0.25 }
        );
      }
      break;
    }

    case 'crystal': {
      const roseMat: FacetMat = {
        base: pal.glowMain,
        light: '#fdf2f8',
        dark: '#9d174d',
        gloss: 0.98,
        translucent: 0.58,
        edgeColor: '#ffffff',
        edgeAlpha: 0.84,
      };
      const cyanMat: FacetMat = {
        base: pal.trimBase,
        light: '#ffffff',
        dark: '#0369a1',
        gloss: 0.98,
        translucent: 0.6,
        edgeColor: '#ffffff',
        edgeAlpha: 0.86,
      };
      const violetMat: FacetMat = {
        base: pal.armorBase,
        light: '#f5d0fe',
        dark: pal.armorDark,
        gloss: 0.96,
        translucent: 0.55,
        edgeColor: '#ffffff',
        edgeAlpha: 0.82,
      };

      const leftMat = variant === 0 ? roseMat : cyanMat;
      const rightMat = variant === 0 ? cyanMat : violetMat;
      const rearMat = variant === 0 ? violetMat : roseMat;

      // Chunky organic asymmetric protruding crystal prisms!
      drawCrystalShard(
        ctx,
        cx - S * (variant === 0 ? 0.14 : -0.10),
        cy - S * 1.12,
        S * (variant === 0 ? 0.78 : 0.60),
        S * 0.30,
        variant === 0 ? -2.18 : -1.88,
        leftMat.base,
        '#ffffff',
        leftMat.dark!
      );
      drawCrystalShard(
        ctx,
        cx - S * (variant === 0 ? -0.06 : 0.20),
        cy + S * 1.12,
        S * (variant === 0 ? 0.62 : 0.80),
        S * 0.30,
        variant === 0 ? 1.92 : 2.24,
        rightMat.base,
        '#ffffff',
        rightMat.dark!
      );

      // Soft overlap shadow
      ctx.save();
      ctx.shadowColor = 'rgba(15, 6, 36, 0.58)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = -4;
      ctx.fillStyle = 'rgba(30, 12, 60, 0.36)';
      ctx.beginPath();
      ctx.moveTo(cx + S * 1.04, cy);
      ctx.lineTo(cx + S * 0.1, cy - S * 1.12);
      ctx.lineTo(cx - S * 1.28, cy);
      ctx.lineTo(cx + S * 0.1, cy + S * 1.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Chunky interlocking prismatic gemstone polygon mosaic
      drawFacet3D(
        ctx,
        [
          [1.04, 0, 0.78],
          [0.18, -1.14, 0.60],
          [-0.76, -0.84, 0.44],
          [0.08, 0, 1.18],
        ],
        cx,
        cy,
        S,
        leftMat
      );
      drawFacet3D(
        ctx,
        [
          [1.04, 0, 0.78],
          [0.08, 0, 1.18],
          [-0.76, 0.84, 0.44],
          [0.18, 1.14, 0.60],
        ],
        cx,
        cy,
        S,
        rightMat
      );
      drawFacet3D(
        ctx,
        [
          [0.08, 0, 1.18],
          [-0.76, -0.84, 0.44],
          [-1.30, 0, 0.68],
          [-0.76, 0.84, 0.44],
        ],
        cx,
        cy,
        S,
        rearMat
      );
      break;
    }

    case 'alien': {
      // Smoothly rounded glossy deep-purple organic carapace segment (distinct organic contour!)
      ctx.save();
      ctx.shadowColor = 'rgba(8, 2, 20, 0.78)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetX = -4;
      ctx.fillStyle = 'rgba(18, 5, 36, 0.5)';
      ctx.beginPath();
      ctx.ellipse(cx - S * 0.1, cy, S * 1.04, S * 1.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rounded multi-faceted glossy purple organic shell
      drawSymFacet3D(
        ctx,
        [
          [0.98, 0, 0.88],
          [0.72, -0.76, 0.72],
          [0.04, -1.06, 0.64],
          [-0.72, -0.84, 0.52],
          [-1.12, 0, 0.76],
          [0.06, 0, 1.10],
        ],
        cx,
        cy,
        S,
        { ...armorMat, gloss: 0.94, edgeColor: pal.armorLight, edgeAlpha: 0.45 }
      );

      // Chunky glowing bioluminescent lime-green dorsal crystal clusters spaced cleanly on variant 0!
      if (variant === 0) {
        for (const side of [-1, 1]) {
          drawBakedGlow(ctx, cx - S * 0.08, cy + side * S * 1.24, S * 0.56, pal.glowMain, 0.58);
          drawFacet3D(
            ctx,
            [
              [0.40, side * 0.74, 0.82],
              [0.24, side * 1.52, 0.76],
              [-0.48, side * 1.44, 0.60],
              [-0.66, side * 0.72, 0.70],
              [-0.12, side * 1.08, 1.12],
            ],
            cx,
            cy,
            S,
            {
              base: pal.trimBase,
              light: pal.trimLight,
              dark: pal.trimDark,
              gloss: 0.92,
              emissive: pal.glowMain,
              emissiveAmt: 0.30,
              edgeColor: pal.trimLight,
              edgeAlpha: 0.62,
            }
          );
        }
      } else {
        // Subtle organic bioluminescent spine ridge on alternating carapace segment
        drawFacet3D(
          ctx,
          [
            [0.42, 0, 1.14],
            [-0.10, -0.34, 1.02],
            [-0.72, 0, 0.94],
            [-0.10, 0.34, 1.02],
          ],
          cx,
          cy,
          S,
          {
            base: pal.trimBase,
            light: pal.trimLight,
            dark: pal.trimDark,
            gloss: 0.90,
            emissive: pal.glowMain,
            emissiveAmt: 0.32,
          }
        );
      }
      break;
    }
  }

  return canvas;
}

// ============================================================================
// 6. SCULPTED 3D TAPERED TAIL TIP BAKER (16 BOLD ICONIC ARCHETYPE TAILS)
// ============================================================================

function bakeTailSprite(arch: SnakeArchetype, pal: ArchetypePalette): CanvasLike | null {
  const canvas = createCanvas(TAIL_CANVAS_W, TAIL_CANVAS_H);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = TAIL_ANCHOR_X;
  const cy = TAIL_ANCHOR_Y;
  const S = TAIL_UNIT;

  const armorMat: FacetMat = {
    base: pal.armorBase,
    light: pal.armorLight,
    dark: pal.armorDark,
    gloss: 0.68,
    metallic: arch === 'robot' || arch === 'chrono' ? 0.74 : 0.3,
    edgeColor: shadeHex(pal.armorLight, 0.16),
    edgeAlpha: 0.38,
  };
  const trimMat: FacetMat = {
    base: pal.trimBase,
    light: pal.trimLight,
    dark: pal.trimDark,
    gloss: 0.86,
    metallic: 0.82,
    edgeColor: pal.trimLight,
    edgeAlpha: 0.52,
  };

  // Soft grounded cast shadow
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 14, 0.42)';
  ctx.beginPath();
  ctx.moveTo(cx + S * 0.7, cy + S * 0.14);
  ctx.lineTo(cx - S * 0.5, cy - S * 0.86);
  ctx.lineTo(cx - S * 3.7, cy + S * 0.16);
  ctx.lineTo(cx - S * 0.5, cy + S * 1.06);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (arch === 'robot') {
    // Articulated silver collar + bold glowing cyan plasma spear tip!
    drawSymFacet3D(
      ctx,
      [
        [0.74, 0, 0.92],
        [0.44, -0.88, 0.58],
        [-0.86, -0.66, 0.48],
        [-0.96, 0, 0.86],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    drawBakedGlow(ctx, cx - S * 2.25, cy, S * 1.55, pal.glowMain, 0.78);
    drawSymFacet3D(
      ctx,
      [
        [-0.78, 0, 0.98],
        [-1.08, -0.72, 0.60],
        [-3.75, 0, 0.50],
      ],
      cx,
      cy,
      S,
      {
        base: pal.glowMain,
        light: '#ffffff',
        dark: shadeHex(pal.glowMain, -0.35),
        emissive: pal.glowMain,
        emissiveAmt: 0.62,
        edgeColor: '#ffffff',
        edgeAlpha: 0.9,
      }
    );
  } else if (arch === 'ninja') {
    // Bold sweeping curved crimson-edged shinobi katana blade tail!
    drawFacet3D(
      ctx,
      [
        [0.74, 0, 0.90],
        [0.28, -0.84, 0.58],
        [-1.45, -0.78, 0.48],
        [-3.85, -0.64, 0.40],
        [-2.35, 0.24, 0.58],
        [-0.50, 0.78, 0.56],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    drawFacet3D(
      ctx,
      [
        [-0.50, 0.78, 0.60],
        [-2.35, 0.24, 0.64],
        [-3.85, -0.64, 0.48],
        [-2.05, 0.58, 0.44],
        [-0.24, 0.98, 0.46],
      ],
      cx,
      cy,
      S,
      { ...trimMat, emissive: pal.glowMain, emissiveAmt: 0.34 }
    );
  } else if (arch === 'chrono') {
    // Large ornate antique-gold astrolabe clock-ring tail ornament!
    drawSymFacet3D(
      ctx,
      [
        [0.74, 0, 0.92],
        [0.26, -0.84, 0.58],
        [-1.55, -0.48, 0.48],
        [-1.85, 0, 0.76],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    drawGearMotif(ctx, cx - S * 2.42, cy, S * 1.12, 10, pal, 0.35);
    ctx.save();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(cx - S * 2.42, cy, S * 0.50, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c140d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - S * 2.42, cy);
    ctx.lineTo(cx - S * 2.42, cy - S * 0.34);
    ctx.moveTo(cx - S * 2.42, cy);
    ctx.lineTo(cx - S * 2.16, cy + S * 0.12);
    ctx.stroke();
    ctx.restore();
  } else if (arch === 'alien') {
    // Glossy deep-purple tapered carapace ending in a bold glowing lime-green alien tail bulb!
    drawSymFacet3D(
      ctx,
      [
        [0.74, 0, 0.92],
        [0.28, -0.84, 0.60],
        [-1.25, -0.58, 0.50],
        [-1.42, 0, 0.84],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    drawBakedGlow(ctx, cx - S * 2.35, cy, S * 1.38, pal.glowMain, 0.72);
    drawSymFacet3D(
      ctx,
      [
        [-1.14, 0, 0.98],
        [-1.65, -0.84, 0.72],
        [-3.55, 0, 0.56],
      ],
      cx,
      cy,
      S,
      {
        base: pal.trimBase,
        light: pal.trimLight,
        dark: pal.trimDark,
        gloss: 0.94,
        emissive: pal.glowMain,
        emissiveAmt: 0.38,
      }
    );
  } else if (arch === 'crystal' || arch === 'frost') {
    const tipColor = arch === 'crystal' ? pal.trimBase : '#7dd3fc';
    const sideColor = arch === 'crystal' ? pal.glowMain : '#38bdf8';
    drawBakedGlow(ctx, cx - S * 1.95, cy, S * 1.35, tipColor, 0.56);
    drawFacet3D(
      ctx,
      [
        [0.76, 0, 0.96],
        [0.14, -0.92, 0.60],
        [-1.55, -0.54, 0.46],
        [-3.75, 0, 0.54],
        [-0.85, 0, 1.08],
      ],
      cx,
      cy,
      S,
      { base: sideColor, light: '#ffffff', dark: pal.armorDark, gloss: 0.98, translucent: 0.58, edgeColor: '#ffffff', edgeAlpha: 0.86 }
    );
    drawFacet3D(
      ctx,
      [
        [0.76, 0, 0.96],
        [-0.85, 0, 1.08],
        [-3.75, 0, 0.54],
        [-1.55, 0.54, 0.46],
        [0.14, 0.92, 0.60],
      ],
      cx,
      cy,
      S,
      { base: tipColor, light: '#ffffff', dark: pal.trimDark, gloss: 0.98, translucent: 0.60, edgeColor: '#ffffff', edgeAlpha: 0.86 }
    );
  } else if (arch === 'phoenix' || arch === 'phantom') {
    drawBakedGlow(ctx, cx - S * 1.85, cy, S * 1.65, pal.glowMain, 0.72);
    drawSymFacet3D(
      ctx,
      [
        [0.76, 0, 0.94],
        [0.20, -0.98, 0.60],
        [-1.42, -0.84, 0.44],
        [-3.85, 0, 0.50],
      ],
      cx,
      cy,
      S,
      {
        base: arch === 'phoenix' ? pal.armorBase : pal.trimBase,
        light: '#ffffff',
        dark: pal.armorDark,
        emissive: pal.glowMain,
        emissiveAmt: 0.48,
        edgeColor: pal.glowAlt,
        edgeAlpha: 0.72,
      }
    );
  } else if (arch === 'angel') {
    // Fanned Pearl-Gold Seraph Feather Plume Tail
    drawBakedGlow(ctx, cx - S * 1.9, cy, S * 1.45, pal.glowMain, 0.55);
    // Outer twin splayed pinion feathers
    drawSymFacet3D(
      ctx,
      [
        [0.48, -0.35, 0.72],
        [-0.75, -1.28, 0.54],
        [-2.75, -1.16, 0.42],
        [-1.95, -0.22, 0.64],
      ],
      cx,
      cy,
      S,
      { ...armorMat, gloss: 0.82, edgeColor: pal.trimLight, edgeAlpha: 0.72 }
    );
    // Central elongated golden-rimmed seraph tail plume
    drawSymFacet3D(
      ctx,
      [
        [0.80, 0, 0.98],
        [0.10, -0.74, 0.70],
        [-2.10, -0.58, 0.56],
        [-3.95, 0, 0.52],
      ],
      cx,
      cy,
      S,
      { ...armorMat, light: '#ffffff', edgeColor: pal.trimLight, edgeAlpha: 0.75 }
    );
    // Golden central quill ridge
    drawSymFacet3D(
      ctx,
      [
        [0.62, 0, 1.04],
        [-0.85, -0.18, 0.88],
        [-3.55, 0, 0.68],
      ],
      cx,
      cy,
      S,
      { ...trimMat, emissive: pal.glowMain, emissiveAmt: 0.4 }
    );
  } else if (arch === 'devil') {
    // Barbed Obsidian-Crimson Demon Spade Tail
    drawBakedGlow(ctx, cx - S * 2.45, cy, S * 1.35, pal.glowMain, 0.65);
    // Narrow armored tail shaft
    drawSymFacet3D(
      ctx,
      [
        [0.76, 0, 0.94],
        [0.24, -0.74, 0.58],
        [-1.85, -0.26, 0.54],
        [-1.95, 0, 0.82],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    // Flared barbed infernal spade tip
    drawSymFacet3D(
      ctx,
      [
        [-1.55, 0, 0.96],
        [-1.12, -1.24, 0.62],
        [-2.25, -0.82, 0.66],
        [-3.92, 0, 0.56],
      ],
      cx,
      cy,
      S,
      { ...trimMat, base: pal.trimBase, emissive: pal.glowMain, emissiveAmt: 0.5 }
    );
  } else if (arch === 'blackhole') {
    // Twin-Pronged Singularity Crescent Tail cradling a floating Void Orb!
    drawBakedGlow(ctx, cx - S * 2.5, cy, S * 1.6, pal.glowMain, 0.78);
    drawSymFacet3D(
      ctx,
      [
        [0.74, 0, 0.92],
        [0.18, -0.86, 0.56],
        [-1.65, -1.16, 0.52],
        [-3.42, -0.76, 0.44],
        [-2.18, -0.46, 0.64],
        [-1.18, 0, 0.82],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    // Floating pitch-black singularity pearl with blazing violet photon ring
    ctx.save();
    ctx.fillStyle = '#05030b';
    ctx.beginPath();
    ctx.arc(cx - S * 2.52, cy, S * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.glowAlt;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  } else if (arch === 'dragon') {
    // Spiked Obsidian Draconic Ridge Club with glowing magma dorsal vents
    drawBakedGlow(ctx, cx - S * 2.0, cy, S * 1.45, pal.glowMain, 0.64);
    // Lateral bone spikes
    drawSymFacet3D(
      ctx,
      [
        [-0.20, -0.58, 0.54],
        [-0.95, -1.35, 0.46],
        [-1.48, -0.52, 0.62],
      ],
      cx,
      cy,
      S,
      trimMat
    );
    drawSymFacet3D(
      ctx,
      [
        [-1.35, -0.46, 0.54],
        [-2.15, -1.18, 0.44],
        [-2.62, -0.34, 0.56],
      ],
      cx,
      cy,
      S,
      trimMat
    );
    // Armored tapered tail keel
    drawSymFacet3D(
      ctx,
      [
        [0.80, 0, 0.98],
        [0.24, -0.86, 0.64],
        [-1.88, -0.52, 0.54],
        [-3.82, 0, 0.58],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    // Glowing furnace spine fissure
    drawSymFacet3D(
      ctx,
      [
        [0.35, 0, 1.04],
        [-1.45, -0.22, 0.86],
        [-3.18, 0, 0.72],
      ],
      cx,
      cy,
      S,
      { base: pal.glowMain, light: '#fef08a', dark: pal.trimDark, emissive: pal.glowMain, emissiveAmt: 0.72 }
    );
  } else if (arch === 'cyber') {
    // Twin-Pronged Digital Data-Fin with neon cyan-magenta holo-core
    drawBakedGlow(ctx, cx - S * 2.15, cy, S * 1.48, pal.glowMain, 0.72);
    drawSymFacet3D(
      ctx,
      [
        [0.74, 0, 0.94],
        [0.22, -0.84, 0.62],
        [-1.55, -0.96, 0.52],
        [-3.55, -0.54, 0.46],
        [-2.35, -0.22, 0.66],
        [-1.12, 0, 0.86],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    // Glowing recessed neon data trace along blade
    drawSymFacet3D(
      ctx,
      [
        [-0.75, -0.22, 0.86],
        [-2.95, -0.52, 0.64],
        [-2.45, -0.24, 0.76],
      ],
      cx,
      cy,
      S,
      { base: pal.glowMain, light: '#ffffff', dark: pal.glowAlt, emissive: pal.glowMain, emissiveAmt: 0.78 }
    );
  } else if (arch === 'venom') {
    // Bulging Emerald Venom Sac + Curved Serrated Acid Stinger
    drawBakedGlow(ctx, cx - S * 2.3, cy, S * 1.45, pal.glowMain, 0.68);
    drawSymFacet3D(
      ctx,
      [
        [0.74, 0, 0.94],
        [0.12, -0.98, 0.66],
        [-1.52, -0.78, 0.58],
        [-1.95, 0, 0.88],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    // Translucent acid sac bulb + wicked stinger needle
    drawSymFacet3D(
      ctx,
      [
        [-1.25, 0, 1.02],
        [-1.65, -0.64, 0.74],
        [-3.88, 0, 0.52],
      ],
      cx,
      cy,
      S,
      {
        base: pal.glowMain,
        light: '#ecfccb',
        dark: pal.armorDark,
        gloss: 0.95,
        emissive: pal.glowMain,
        emissiveAmt: 0.58,
        edgeColor: '#d9f99d',
        edgeAlpha: 0.85,
      }
    );
  } else if (arch === 'storm') {
    // Forked Tesla Arc Conductor Tail (twin jagged lightning prongs + charged core)
    drawBakedGlow(ctx, cx - S * 2.25, cy, S * 1.55, pal.glowMain, 0.78);
    drawSymFacet3D(
      ctx,
      [
        [0.76, 0, 0.94],
        [0.28, -0.82, 0.60],
        [-1.42, -0.58, 0.54],
        [-1.65, 0, 0.86],
      ],
      cx,
      cy,
      S,
      armorMat
    );
    // Twin jagged conductor prongs
    drawSymFacet3D(
      ctx,
      [
        [-1.12, -0.24, 0.82],
        [-2.35, -1.08, 0.62],
        [-3.78, -0.42, 0.52],
        [-2.58, -0.46, 0.72],
        [-1.58, 0, 0.92],
      ],
      cx,
      cy,
      S,
      { ...trimMat, emissive: pal.glowMain, emissiveAmt: 0.65, edgeColor: '#ffffff', edgeAlpha: 0.88 }
    );
  } else {
    // VAMPIRE — Scalloped Crimson-Obsidian Twin Bat-Wing Tail Fin
    drawBakedGlow(ctx, cx - S * 1.95, cy, S * 1.38, pal.glowMain, 0.62);
    // Sweeping scalloped bat-wing membranes
    drawSymFacet3D(
      ctx,
      [
        [0.45, -0.42, 0.74],
        [-0.88, -1.42, 0.54],
        [-2.18, -1.02, 0.48],
        [-1.72, -0.48, 0.62],
        [-3.45, -0.42, 0.44],
        [-2.45, 0, 0.78],
      ],
      cx,
      cy,
      S,
      { ...armorMat, base: pal.trimDark, light: pal.trimBase, edgeColor: pal.glowMain, edgeAlpha: 0.68 }
    );
    // Central scarlet-edged stiletto tail spine
    drawSymFacet3D(
      ctx,
      [
        [0.80, 0, 0.98],
        [0.20, -0.62, 0.70],
        [-1.85, -0.26, 0.64],
        [-3.90, 0, 0.58],
      ],
      cx,
      cy,
      S,
      { ...trimMat, emissive: pal.glowMain, emissiveAmt: 0.44 }
    );
  }

  return canvas;
}

// ============================================================================
// 7. RUNTIME 3D SNAKE MODEL RENDERER CLASS (CACHE + ARC-LENGTH RIGGING)
// ============================================================================

export class SnakeModelRenderer {
  private static rigCache: Map<string, CachedSnakeRig> = new Map();
  private static readonly maxCacheEntries = 64;

  public static clearCache(): void {
    SnakeModelRenderer.rigCache.clear();
  }

  private getPitchRatio(arch: SnakeArchetype): number {
    switch (arch) {
      case 'robot':
        return 1.38;
      case 'crystal':
      case 'frost':
        return 1.24;
      case 'alien':
        return 1.32;
      case 'chrono':
        return 1.30;
      case 'phoenix':
      case 'angel':
      case 'dragon':
        return 1.26;
      default:
        return 1.28;
    }
  }

  public getOrBakeRig(skin: SkinDef, archetype: SnakeArchetype): CachedSnakeRig | null {
    const key = `${skin.id}__${archetype}`;
    const existing = SnakeModelRenderer.rigCache.get(key);
    if (existing) return existing;

    if (SnakeModelRenderer.rigCache.size >= SnakeModelRenderer.maxCacheEntries) {
      const oldestKey = SnakeModelRenderer.rigCache.keys().next().value;
      if (oldestKey) SnakeModelRenderer.rigCache.delete(oldestKey);
    }

    const palette = resolvePalette(archetype, skin);
    const headCanvas = bakeHeadSprite(archetype, palette);
    const plateA = bakeBodyPlate(archetype, palette, 0);
    const plateB = bakeBodyPlate(archetype, palette, 1);
    const tailCanvas = bakeTailSprite(archetype, palette);

    if (!headCanvas || !plateA || !plateB || !tailCanvas) return null;

    const rig: CachedSnakeRig = {
      archetype,
      palette,
      headCanvas,
      plateA,
      plateB,
      tailCanvas,
      pitchRatio: this.getPitchRatio(archetype),
      headScaleMult: 1.34,
      hasTongue: archetype === 'venom' || archetype === 'dragon',
    };
    SnakeModelRenderer.rigCache.set(key, rig);
    return rig;
  }

  public drawSnakeModel(
    ctx: CanvasRenderingContext2D,
    snake: Snake,
    skin: SkinDef,
    archetype: SnakeArchetype,
    baseRadius: number,
    segRadii: number[],
    segAngles: number[],
    leftPoints: Array<{ x: number; y: number }>,
    rightPoints: Array<{ x: number; y: number }>,
    splineIndices: number[],
    tailTipX: number,
    tailTipY: number,
    tailExhaustAngle: number
  ): void {
    const rig = this.getOrBakeRig(skin, archetype);
    if (!rig) return;

    const totalSegs = snake.segments.length;
    const splineCount = splineIndices.length;
    const firstIdx = splineIndices[0];
    const now = Date.now();
    const seed =
      (snake.id.charCodeAt(0) || 1) * 31 + (snake.id.charCodeAt(snake.id.length - 1) || 7);

    // ------------------------------------------------------------------------
    // PASS 1: Soft Grounded 3D Underbelly Cast Shadow
    // ------------------------------------------------------------------------
    ctx.save();
    ctx.fillStyle = 'rgba(3, 6, 14, 0.48)';
    const shX = baseRadius * 0.18;
    const shY = baseRadius * 0.28;
    ctx.beginPath();
    ctx.moveTo(leftPoints[firstIdx].x + shX, leftPoints[firstIdx].y + shY);
    for (let k = 1; k < splineCount; k++) {
      const prev = leftPoints[splineIndices[k - 1]];
      const cur = leftPoints[splineIndices[k]];
      ctx.quadraticCurveTo(
        prev.x + shX,
        prev.y + shY,
        (prev.x + cur.x) * 0.5 + shX,
        (prev.y + cur.y) * 0.5 + shY
      );
    }
    ctx.lineTo(tailTipX + shX, tailTipY + shY);
    for (let k = splineCount - 1; k >= 1; k--) {
      const prev = rightPoints[splineIndices[k]];
      const next = rightPoints[splineIndices[k - 1]];
      ctx.quadraticCurveTo(
        prev.x + shX,
        prev.y + shY,
        (prev.x + next.x) * 0.5 + shX,
        (prev.y + next.y) * 0.5 + shY
      );
    }
    ctx.lineTo(rightPoints[firstIdx].x + shX, rightPoints[firstIdx].y + shY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ------------------------------------------------------------------------
    // PASS 2: Seamless Recessed Dark Inner Joint Core (Zero Gaps on Hairpin Turns)
    // ------------------------------------------------------------------------
    ctx.save();
    const coreScale = 0.82;
    ctx.beginPath();
    for (let k = 0; k < splineCount; k++) {
      const idx = splineIndices[k];
      const seg = snake.segments[idx];
      const lp = leftPoints[idx];
      const px = seg.x + (lp.x - seg.x) * coreScale;
      const py = seg.y + (lp.y - seg.y) * coreScale;
      if (k === 0) ctx.moveTo(px, py);
      else {
        const pIdx = splineIndices[k - 1];
        const pSeg = snake.segments[pIdx];
        const pLp = leftPoints[pIdx];
        const prevX = pSeg.x + (pLp.x - pSeg.x) * coreScale;
        const prevY = pSeg.y + (pLp.y - pSeg.y) * coreScale;
        ctx.quadraticCurveTo(prevX, prevY, (prevX + px) * 0.5, (prevY + py) * 0.5);
      }
    }
    ctx.lineTo(tailTipX, tailTipY);
    for (let k = splineCount - 1; k >= 1; k--) {
      const idx = splineIndices[k];
      const seg = snake.segments[idx];
      const rp = rightPoints[idx];
      const curX = seg.x + (rp.x - seg.x) * coreScale;
      const curY = seg.y + (rp.y - seg.y) * coreScale;

      const nIdx = splineIndices[k - 1];
      const nSeg = snake.segments[nIdx];
      const nRp = rightPoints[nIdx];
      const nextX = nSeg.x + (nRp.x - nSeg.x) * coreScale;
      const nextY = nSeg.y + (nRp.y - nSeg.y) * coreScale;
      ctx.quadraticCurveTo(curX, curY, (curX + nextX) * 0.5, (curY + nextY) * 0.5);
    }
    ctx.closePath();
    ctx.fillStyle = rig.palette.jointColor;
    ctx.fill();
    ctx.strokeStyle = 'rgba(2, 5, 12, 0.58)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // ------------------------------------------------------------------------
    // PASS 3: Temporally Stable Arc-Length Sampled Overlapping 3D Armor Plates
    // ------------------------------------------------------------------------
    const cumDist: number[] = new Array(totalSegs);
    cumDist[0] = 0;
    for (let i = 1; i < totalSegs; i++) {
      const a = snake.segments[i - 1];
      const b = snake.segments[i];
      cumDist[i] = cumDist[i - 1] + Math.hypot(a.x - b.x, a.y - b.y);
    }
    const totalArcLen = cumDist[totalSegs - 1];

    const maxPlates = 56;
    const estPlates = totalArcLen / Math.max(9, baseRadius * rig.pitchRatio * 0.78);
    const adaptiveBoost = estPlates > maxPlates ? estPlates / maxPlates : 1.0;

    interface PlatePose {
      x: number;
      y: number;
      angle: number;
      r: number;
      idx: number;
    }
    const poses: PlatePose[] = [];

    let curSeg = 0;
    let d = baseRadius * 0.85;
    // Leave clean sculpted room at rear for the custom 3D tapered tail blade/ring/bulb
    const tailReserve = Math.max(10, baseRadius * 1.15);
    const stopDist = Math.max(d + 1, totalArcLen - tailReserve);
    let plateIndex = 0;

    while (d <= stopDist && plateIndex < 68) {
      while (curSeg < totalSegs - 2 && cumDist[curSeg + 1] < d) {
        curSeg++;
      }
      const d0 = cumDist[curSeg];
      const d1 = cumDist[curSeg + 1];
      const segLen = d1 - d0;
      const frac = segLen > 0.001 ? clamp((d - d0) / segLen, 0, 1) : 0;

      const s0 = snake.segments[curSeg];
      const s1 = snake.segments[curSeg + 1];
      const x = s0.x + (s1.x - s0.x) * frac;
      const y = s0.y + (s1.y - s0.y) * frac;
      // Keep muscular mid-to-rear body fullness so plates stay crisp and readable down to the tail
      const rawR = segRadii[curSeg] + (segRadii[curSeg + 1] - segRadii[curSeg]) * frac;
      const r = Math.max(baseRadius * 0.44, rawR);

      let aDiff = segAngles[curSeg + 1] - segAngles[curSeg];
      while (aDiff > Math.PI) aDiff -= Math.PI * 2;
      while (aDiff < -Math.PI) aDiff += Math.PI * 2;
      const angle = segAngles[curSeg] + aDiff * frac;

      poses.push({ x, y, angle, r, idx: plateIndex });

      const step = Math.max(6.2, r * rig.pitchRatio * adaptiveBoost);
      d += step;
      plateIndex++;
    }

    // 3.1 Draw Bold Custom 3D Sculpted Tapered Tail Tip anchored seamlessly under last body plate
    const tailAnchor = poses.length > 0 ? poses[poses.length - 1] : null;
    const tailScaleR = tailAnchor
      ? Math.max(6.8, tailAnchor.r * 1.12)
      : Math.max(6.8, baseRadius * 0.58);
    const tailForwardAngle = tailAnchor ? tailAnchor.angle : tailExhaustAngle + Math.PI;
    // Shift anchor slightly rearward so the sculpted tail emerges seamlessly from under the final plate's lip
    const anchorShift = tailScaleR * 0.48;
    const tailPosX =
      (tailAnchor ? tailAnchor.x : snake.segments[totalSegs - 1].x) -
      Math.cos(tailForwardAngle) * anchorShift;
    const tailPosY =
      (tailAnchor ? tailAnchor.y : snake.segments[totalSegs - 1].y) -
      Math.sin(tailForwardAngle) * anchorShift;

    ctx.save();
    ctx.translate(tailPosX, tailPosY);
    ctx.rotate(tailForwardAngle);
    const tailScale = tailScaleR / TAIL_UNIT;
    ctx.drawImage(
      rig.tailCanvas as CanvasImageSource,
      -TAIL_ANCHOR_X * tailScale,
      -TAIL_ANCHOR_Y * tailScale,
      TAIL_CANVAS_W * tailScale,
      TAIL_CANVAS_H * tailScale
    );
    ctx.restore();

    // 3.2 Draw Overlapping 3D Articulated Body Armor Plates from TAIL -> NECK!
    ctx.save();
    for (let i = poses.length - 1; i >= 0; i--) {
      const p = poses[i];
      const plateImg = p.idx % 2 === 0 ? rig.plateA : rig.plateB;
      const drawSize = (p.r / PLATE_UNIT) * PLATE_CANVAS_SIZE;
      const half = drawSize * 0.5;

      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.drawImage(plateImg as CanvasImageSource, -half, -half, drawSize, drawSize);
      ctx.rotate(-p.angle);
      ctx.translate(-p.x, -p.y);
    }
    ctx.restore();

    // ------------------------------------------------------------------------
    // PASS 4: Lightweight Dynamic Live Archetype Accents (Zero shadowBlur!)
    // ------------------------------------------------------------------------
    this.drawLiveArchetypeAccents(ctx, snake, rig, poses, baseRadius, now, seed);

    // ------------------------------------------------------------------------
    // PASS 5: Sculpted 3D Head Sprite Seamlessly Mounted Over Neck Collar
    // ------------------------------------------------------------------------
    const head = snake.segments[0];
    const headR = baseRadius * rig.headScaleMult;

    ctx.save();
    ctx.translate(head.x, head.y);
    // Subtle physical turn lean & boost lunge feel
    const turnLean = Math.max(-0.14, Math.min(0.14, (snake.turnRate || 0) * 1.15));
    ctx.rotate(head.angle + turnLean);
    if (snake.isBoosting) {
      ctx.scale(1.05, 0.97);
    }

    if (rig.hasTongue) {
      const tongueCycle = (now + seed * 47) % 2800;
      if (tongueCycle < 580) {
        const tp = tongueCycle < 290 ? tongueCycle / 290 : (580 - tongueCycle) / 290;
        const startX = headR * 1.24;
        const reach = headR * (0.40 + tp * 0.65);
        const quiver = Math.sin(now * 0.055) * 1.6;
        const forkX = startX + reach * 0.62;
        const spread = headR * 0.22 * tp;

        ctx.strokeStyle = archetype === 'venom' ? '#84ff00' : '#e11d48';
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(forkX, quiver);
        ctx.lineTo(forkX + reach * 0.38, quiver - spread);
        ctx.moveTo(forkX, quiver);
        ctx.lineTo(forkX + reach * 0.38, quiver + spread);
        ctx.stroke();
      }
    }

    const headDrawSize = (headR / HEAD_UNIT) * HEAD_CANVAS_SIZE;
    const headHalf = headDrawSize * 0.5;
    ctx.drawImage(
      rig.headCanvas as CanvasImageSource,
      -headHalf,
      -headHalf,
      headDrawSize,
      headDrawSize
    );

    // Live ticking clock hands on CHRONO crown dial
    if (archetype === 'chrono') {
      const clockX = headR * 0.18;
      const clockR = headR * 0.45;
      const secAngle = ((now * 0.0022) % (Math.PI * 2)) - Math.PI / 2;
      const minAngle = ((now * 0.00025) % (Math.PI * 2)) - Math.PI / 2;

      ctx.strokeStyle = '#1c140d';
      ctx.lineWidth = Math.max(1.3, headR * 0.08);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(clockX, 0);
      ctx.lineTo(clockX + Math.cos(minAngle) * clockR * 0.60, Math.sin(minAngle) * clockR * 0.60);
      ctx.stroke();

      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = Math.max(1.1, headR * 0.058);
      ctx.beginPath();
      ctx.moveTo(clockX, 0);
      ctx.lineTo(clockX + Math.cos(secAngle) * clockR * 0.84, Math.sin(secAngle) * clockR * 0.84);
      ctx.stroke();
    } else if (archetype === 'angel') {
      const phase = now * 0.0032 + seed;
      const gx = headR * 1.44 + Math.cos(phase) * headR * 0.27;
      const gy = Math.sin(phase) * headR * 0.68;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(gx, gy, headR * 0.095, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawLiveArchetypeAccents(
    ctx: CanvasRenderingContext2D,
    snake: Snake,
    rig: CachedSnakeRig,
    poses: Array<{ x: number; y: number; angle: number; r: number; idx: number }>,
    baseRadius: number,
    now: number,
    seed: number
  ): void {
    if (poses.length < 3) return;
    const arch = rig.archetype;
    const boostBoost = snake.isBoosting ? 1.25 : 1.0;

    if (arch === 'storm') {
      // Branching electric-blue lightning bolts crackling along BOTH mid-body flanks
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const boltDefs = [
        { startFrac: 0.12, span: 4, side: -1 },
        { startFrac: 0.42, span: 4, side: 1 },
        { startFrac: 0.68, span: 3, side: -1 },
      ];
      for (let b = 0; b < boltDefs.length; b++) {
        const def = boltDefs[b];
        const startIdx = Math.min(poses.length - 3, Math.floor(poses.length * def.startFrac));
        const endIdx = Math.min(poses.length - 1, startIdx + def.span);
        if (endIdx <= startIdx) continue;

        ctx.beginPath();
        for (let k = startIdx; k <= endIdx; k++) {
          const p = poses[k];
          const nx = -Math.sin(p.angle) * def.side;
          const ny = Math.cos(p.angle) * def.side;
          const midLift =
            k === startIdx || k === endIdx
              ? 0.68
              : 1.44 + Math.sin(now * 0.03 + k * 5.7 + b * 2.1 + seed) * 0.38;
          const bx = p.x + nx * p.r * midLift;
          const by = p.y + ny * p.r * midLift;
          if (k === startIdx) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.strokeStyle = withAlpha(rig.palette.glowMain, 0.76);
        ctx.lineWidth = Math.max(2.0, baseRadius * 0.15);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.lineWidth = Math.max(0.85, baseRadius * 0.055);
        ctx.stroke();
      }
      ctx.restore();
    } else if (arch === 'phoenix') {
      ctx.save();
      const count = Math.min(5, Math.floor(poses.length / 2));
      for (let k = 0; k < count; k++) {
        const pi = Math.min(poses.length - 1, 1 + k * 2);
        const p = poses[pi];
        const side = k % 2 === 0 ? 1 : -1;
        const drift = (now * 0.002 + k * 0.37 + seed) % 1;
        const nx = -Math.sin(p.angle) * side;
        const ny = Math.cos(p.angle) * side;
        const dist = p.r * (1.05 + drift * 0.68);
        const ex = p.x + nx * dist - Math.cos(p.angle) * drift * p.r * 0.55;
        const ey = p.y + ny * dist - Math.sin(p.angle) * drift * p.r * 0.55;
        const alpha = Math.sin(drift * Math.PI) * 0.86;
        ctx.fillStyle =
          k % 2 === 0
            ? `rgba(254,240,138,${alpha.toFixed(2)})`
            : `rgba(251,146,60,${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(1.5, p.r * 0.14 * (1 - drift * 0.4)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (arch === 'frost') {
      ctx.save();
      const count = Math.min(4, Math.floor(poses.length / 2));
      for (let k = 0; k < count; k++) {
        const pi = Math.min(poses.length - 1, 1 + k * 2);
        const p = poses[pi];
        const tw = 0.55 + 0.45 * Math.sin(now * 0.004 + k * 2.1 + seed);
        const side = k % 2 === 0 ? 1 : -1;
        const nx = -Math.sin(p.angle) * side;
        const ny = Math.cos(p.angle) * side;
        const sx = p.x + nx * p.r * 1.2;
        const sy = p.y + ny * p.r * 1.2;
        const r = Math.max(2.2, p.r * 0.24 * tw);
        ctx.strokeStyle = `rgba(255,255,255,${(tw * 0.86).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx - r, sy);
        ctx.lineTo(sx + r, sy);
        ctx.moveTo(sx, sy - r);
        ctx.lineTo(sx, sy + r);
        ctx.moveTo(sx - r * 0.7, sy - r * 0.7);
        ctx.lineTo(sx + r * 0.7, sy + r * 0.7);
        ctx.moveTo(sx - r * 0.7, sy + r * 0.7);
        ctx.lineTo(sx + r * 0.7, sy - r * 0.7);
        ctx.stroke();
      }
      ctx.restore();
    } else if (arch === 'angel') {
      // Pearl-gold dorsal starlight pinpoints along feathered spine
      ctx.save();
      const step = Math.max(2, Math.floor(poses.length / 5));
      for (let i = 1; i < poses.length - 1; i += step) {
        const p = poses[i];
        const tw = 0.45 + 0.55 * Math.sin(now * 0.0042 - i * 0.8 + seed);
        const r = Math.max(2.0, p.r * 0.22 * tw);
        ctx.fillStyle = `rgba(255,251,235,${(0.75 * tw).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - r);
        ctx.lineTo(p.x + r * 0.35, p.y - r * 0.35);
        ctx.lineTo(p.x + r, p.y);
        ctx.lineTo(p.x + r * 0.35, p.y + r * 0.35);
        ctx.lineTo(p.x, p.y + r);
        ctx.lineTo(p.x - r * 0.35, p.y + r * 0.35);
        ctx.lineTo(p.x - r, p.y);
        ctx.lineTo(p.x - r * 0.35, p.y - r * 0.35);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (arch === 'devil' || arch === 'dragon') {
      // Breathing molten furnace spine vents traveling head-to-tail
      ctx.save();
      const step = Math.max(2, Math.floor(poses.length / 6));
      for (let i = 1; i < poses.length - 1; i += step) {
        const p = poses[i];
        const heat = 0.4 + 0.6 * Math.sin(now * 0.0055 * boostBoost - i * 0.75 + seed);
        const len = p.r * 0.46;
        const vx = Math.cos(p.angle) * len * 0.5;
        const vy = Math.sin(p.angle) * len * 0.5;
        ctx.strokeStyle =
          arch === 'devil'
            ? `rgba(249,115,22,${(0.78 * heat).toFixed(2)})`
            : `rgba(250,204,21,${(0.82 * heat).toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, p.r * 0.14);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x - vx, p.y - vy);
        ctx.lineTo(p.x + vx, p.y + vy);
        ctx.stroke();
      }
      ctx.restore();
    } else if (arch === 'blackhole') {
      // Orbiting dark-violet photon flecks pulled closely around mid-body
      ctx.save();
      const count = Math.min(4, Math.floor(poses.length / 3));
      for (let k = 0; k < count; k++) {
        const pi = Math.min(poses.length - 1, 2 + k * 3);
        const p = poses[pi];
        const a = now * 0.0045 + k * 1.9 + seed;
        const px = p.x + Math.cos(a) * p.r * 0.96;
        const py = p.y + Math.sin(a) * p.r * 0.96;
        ctx.fillStyle = k % 2 === 0 ? 'rgba(196,181,253,0.85)' : 'rgba(124,58,237,0.85)';
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
      ctx.restore();
    } else if (arch === 'robot' || arch === 'cyber') {
      // Traveling crisp telemetry LED pulse running smoothly down the armored spine
      ctx.save();
      const pulsePos = ((now * 0.006 * boostBoost + seed) % 1) * (poses.length - 1);
      for (let i = 1; i < poses.length - 1; i++) {
        const dist = Math.abs(i - pulsePos);
        if (dist > 2.2) continue;
        const p = poses[i];
        const glow = 1 - dist / 2.2;
        const nx = -Math.sin(p.angle) * p.r * 0.42;
        const ny = Math.cos(p.angle) * p.r * 0.42;
        ctx.fillStyle =
          arch === 'cyber'
            ? i % 2 === 0
              ? `rgba(34,211,238,${(0.9 * glow).toFixed(2)})`
              : `rgba(236,72,153,${(0.85 * glow).toFixed(2)})`
            : `rgba(125,211,252,${(0.9 * glow).toFixed(2)})`;
        ctx.fillRect(p.x + nx - 1.5, p.y + ny - 1.5, 3, 3);
        ctx.fillRect(p.x - nx - 1.5, p.y - ny - 1.5, 3, 3);
      }
      ctx.restore();
    } else if (arch === 'venom' || arch === 'alien') {
      // Pulsing bioluminescent acid/spore nodes embedded along the dorsal ridge
      ctx.save();
      const step = Math.max(2, Math.floor(poses.length / 5));
      for (let i = 1; i < poses.length - 1; i += step) {
        const p = poses[i];
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.005 - i * 1.1 + seed);
        ctx.fillStyle =
          arch === 'venom'
            ? `rgba(190,242,100,${(0.75 * pulse).toFixed(2)})`
            : `rgba(45,212,191,${(0.8 * pulse).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.6, p.r * 0.16 * (0.7 + pulse * 0.4)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (arch === 'crystal') {
      // Sharp prismatic cyan/pink specular gleams flashing across crystal facets
      ctx.save();
      const step = Math.max(2, Math.floor(poses.length / 5));
      for (let i = 1; i < poses.length - 1; i += step) {
        const p = poses[i];
        const glint = Math.max(0, Math.sin(now * 0.0048 + i * 1.6 + seed));
        if (glint < 0.4) continue;
        const r = p.r * 0.28 * glint;
        ctx.strokeStyle = i % 2 === 0 ? `rgba(244,114,182,${glint.toFixed(2)})` : `rgba(255,255,255,${glint.toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x - r, p.y);
        ctx.lineTo(p.x + r, p.y);
        ctx.moveTo(p.x, p.y - r);
        ctx.lineTo(p.x, p.y + r);
        ctx.stroke();
      }
      ctx.restore();
    } else if (arch === 'vampire') {
      // Rhythmic scarlet heartbeat vein pulse traveling down obsidian spine
      ctx.save();
      const beat = Math.pow(Math.max(0, Math.sin(now * 0.0042 + seed)), 4);
      if (beat > 0.1) {
        const step = Math.max(2, Math.floor(poses.length / 5));
        ctx.fillStyle = `rgba(225,29,72,${(0.82 * beat).toFixed(2)})`;
        for (let i = 1; i < poses.length - 1; i += step) {
          const p = poses[i];
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1.6, p.r * 0.17 * beat), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (arch === 'phantom') {
      // Translucent spectral violet wisps undulating off dorsal edges
      ctx.save();
      const step = Math.max(2, Math.floor(poses.length / 4));
      for (let i = 1; i < poses.length - 1; i += step) {
        const p = poses[i];
        const phase = Math.sin(now * 0.004 + i * 1.4 + seed);
        const nx = -Math.sin(p.angle) * phase * p.r * 0.85;
        const ny = Math.cos(p.angle) * phase * p.r * 0.85;
        ctx.fillStyle = `rgba(216,180,254,${(0.32 + Math.abs(phase) * 0.25).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x + nx, p.y + ny, Math.max(2, p.r * 0.2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (arch === 'chrono') {
      // Crisp cyan-gold temporal ticks pulsing sequentially down clockwork plates
      ctx.save();
      const activeIdx = Math.floor((now * 0.008 + seed) % Math.max(2, poses.length - 1));
      const p = poses[Math.min(poses.length - 1, Math.max(1, activeIdx))];
      ctx.strokeStyle = 'rgba(34,211,238,0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (arch === 'ninja') {
      // Restrained metallic crimson edge glint traveling along shinobi plates
      ctx.save();
      const idx = Math.floor(((now * 0.005 + seed) % 1) * Math.max(2, poses.length - 1));
      const p = poses[Math.min(poses.length - 1, Math.max(1, idx))];
      const vx = Math.cos(p.angle) * p.r * 0.4;
      const vy = Math.sin(p.angle) * p.r * 0.4;
      ctx.strokeStyle = 'rgba(220,38,38,0.78)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x - vx, p.y - vy);
      ctx.lineTo(p.x + vx, p.y + vy);
      ctx.stroke();
      ctx.restore();
    }
  }
}
