import { ArenaThemeId, MapObstacle } from '../../types';

export interface TerrainPatch {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation: number;
  colorIndex: 0 | 1 | 2;
}

export interface GroundSanctumRing {
  x: number;
  y: number;
  radius: number;
  innerRadius: number;
  spokes: number;
}

export type ArenaPropKind = 'rock_cluster' | 'crystal_cluster' | 'flora_tuft' | 'ruin_slab';

export interface ArenaProp {
  id: number;
  kind: ArenaPropKind;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  phase: number;
  variant: number; // 0..2 deterministic silhouette variation
  boundingRadius: number;
}

export interface AmbientMote {
  x: number; // 0..1 normalized screen-wrap coord
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  parallax: number;
  colorIndex: 0 | 1;
}

export interface ArenaWorldData {
  themeId: ArenaThemeId;
  worldSize: number;
  terrainPatches: TerrainPatch[];
  sanctumRings: GroundSanctumRing[];
  props: ArenaProp[];
  motes: AmbientMote[];
}

// Fast deterministic PRNG (Mulberry32) so every arena theme feels curated & consistent
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashThemeId(id: ArenaThemeId): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function overlapsObstacle(x: number, y: number, pad: number, obstacles: MapObstacle[]): boolean {
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const r =
      obs.shape === 'circle'
        ? (obs.radius || 50) + pad
        : Math.max(obs.width || 80, obs.height || 80) * 0.65 + pad;
    const dx = x - obs.x;
    const dy = y - obs.y;
    if (dx * dx + dy * dy < r * r) return true;
  }
  return false;
}

/**
 * Generates deterministic, non-obstructing environmental layers for the arena:
 * subtle terrain basins, carved floor sanctum rings for wayfinding, weathered
 * stone/crystal/flora props kept clear of collision geometry, and drifting motes.
 */
export function generateArenaEnvironment(
  worldSize: number,
  themeId: ArenaThemeId,
  obstacles: MapObstacle[]
): ArenaWorldData {
  const rand = createRng(hashThemeId(themeId) ^ worldSize);
  const C = worldSize / 2;

  // 1. Broad subtle terrain patches (organic depth variation without clutter)
  const terrainPatches: TerrainPatch[] = [];
  for (let i = 0; i < 110; i++) {
    const margin = 160;
    terrainPatches.push({
      x: margin + rand() * (worldSize - margin * 2),
      y: margin + rand() * (worldSize - margin * 2),
      rx: 130 + rand() * 230,
      ry: 100 + rand() * 190,
      rotation: rand() * Math.PI,
      colorIndex: Math.floor(rand() * 3) as 0 | 1 | 2,
    });
  }

  // 2. Landmark floor sanctum rings (center + 4 quadrant shrines for intuitive spatial orientation)
  const qOff = worldSize * 0.26;
  const sanctumRings: GroundSanctumRing[] = [
    { x: C, y: C, radius: 440, innerRadius: 290, spokes: 8 },
    { x: C - qOff, y: C - qOff, radius: 240, innerRadius: 155, spokes: 6 },
    { x: C + qOff, y: C - qOff, radius: 240, innerRadius: 155, spokes: 6 },
    { x: C - qOff, y: C + qOff, radius: 240, innerRadius: 155, spokes: 6 },
    { x: C + qOff, y: C + qOff, radius: 240, innerRadius: 155, spokes: 6 },
  ];

  // 3. Curated environmental props (rocks, crystals, swaying flora, carved ruin slabs)
  const props: ArenaProp[] = [];
  let propId = 1;
  const targetProps = 240;
  let attempts = 0;

  while (props.length < targetProps && attempts < 900) {
    attempts++;
    const margin = 130;
    const x = margin + rand() * (worldSize - margin * 2);
    const y = margin + rand() * (worldSize - margin * 2);

    // Keep clear of collision obstacles so terrain decor never confuses collision silhouettes
    if (overlapsObstacle(x, y, 68, obstacles)) continue;

    // Soft spacing check against immediate neighbor props to prevent noisy piles
    let tooClose = false;
    for (let i = Math.max(0, props.length - 40); i < props.length; i++) {
      const p = props[i];
      const dx = x - p.x;
      const dy = y - p.y;
      if (dx * dx + dy * dy < 105 * 105) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const roll = rand();
    let kind: ArenaPropKind = 'rock_cluster';
    if (roll < 0.30) kind = 'flora_tuft';
    else if (roll < 0.56) kind = 'rock_cluster';
    else if (roll < 0.78) kind = 'ruin_slab';
    else kind = 'crystal_cluster';

    const scale = 0.78 + rand() * 0.58;
    props.push({
      id: propId++,
      kind,
      x,
      y,
      scale,
      rotation: rand() * Math.PI * 2,
      phase: rand() * Math.PI * 2,
      variant: Math.floor(rand() * 3),
      boundingRadius: Math.round(52 * scale),
    });
  }

  // 4. Lightweight screen-wrapped ambient atmospheric motes (fireflies / spores / starlight)
  const motes: AmbientMote[] = [];
  for (let i = 0; i < 58; i++) {
    motes.push({
      x: rand(),
      y: rand(),
      vx: (rand() - 0.5) * 14,
      vy: -4 - rand() * 12,
      size: 1.4 + rand() * 2.2,
      phase: rand() * Math.PI * 2,
      parallax: 0.85 + rand() * 0.28,
      colorIndex: (i % 2) as 0 | 1,
    });
  }

  return {
    themeId,
    worldSize,
    terrainPatches,
    sanctumRings,
    props,
    motes,
  };
}
