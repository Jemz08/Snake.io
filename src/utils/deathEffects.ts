import { DeathEffectDef, DeathEffectType } from '../types';

export const DEATH_EFFECTS: DeathEffectDef[] = [
  {
    id: 'retro-pixel-kaboom',
    name: '8-Bit Arcade Kaboom',
    price: 0,
    badge: '8-bit classic',
    description: 'Multi-stage pixel explosion with fire puffs, smoke plumes, and shrapnel.',
    primaryColor: '#f97316',
    secondaryColor: '#facc15',
    icon: 'kaboom',
    particleCount: 48,
  },
  {
    id: 'retro-crt-glitch',
    name: 'CRT Fatal Glitch 0x00',
    price: 150,
    badge: 'Cyber CRT',
    description: 'RGB chromatic split, horizontal scanline tear, and cascading hex blocks.',
    primaryColor: '#22c55e',
    secondaryColor: '#ec4899',
    icon: 'glitch',
    particleCount: 52,
  },
  {
    id: 'retro-comic-boom',
    name: 'Comic Pop Burst',
    price: 250,
    badge: 'Comic pop',
    description: 'Golden pop-art starburst with halftone dot rings and bold comic stamps.',
    primaryColor: '#f43f5e',
    secondaryColor: '#fbbf24',
    icon: 'comic',
    particleCount: 50,
  },
  {
    id: 'retro-arcade-ghost',
    name: '8-Bit Ghost Ascension',
    price: 350,
    badge: 'Soul ghost',
    description: 'Serpent dissolves into pixel dust while an 8-bit ghost ascends with halo rings.',
    primaryColor: '#38bdf8',
    secondaryColor: '#a855f7',
    icon: 'ghost',
    particleCount: 42,
  },
  {
    id: 'retro-coin-jackpot',
    name: 'Arcade Jackpot 777',
    price: 450,
    badge: 'Jackpot 777',
    description: 'Spinning 8-bit gold coins, lucky 777 badges, and chiptune starbursts.',
    primaryColor: '#fbbf24',
    secondaryColor: '#f59e0b',
    icon: 'coin',
    particleCount: 58,
  },
  {
    id: 'retro-pixel-skull',
    name: '16-Bit Doom Skull',
    price: 550,
    badge: 'Doom skull',
    description: '16-bit boss skull erupts from the wreckage with crimson eye lasers and bone shards.',
    primaryColor: '#ef4444',
    secondaryColor: '#f97316',
    icon: 'skull',
    particleCount: 54,
  },
  {
    id: 'retro-synth-vector',
    name: 'Neon Synth Vector Grid',
    price: 650,
    badge: '80s vector',
    description: '80s arcade cabinet wireframe rupture shattering into neon laser spikes.',
    primaryColor: '#06b6d4',
    secondaryColor: '#f43f5e',
    icon: 'vector',
    particleCount: 50,
  },
  {
    id: 'retro-voxel-shatter',
    name: '3D Voxel Collapse',
    price: 750,
    badge: '3D voxel',
    description: 'Target crumbles into tumbling isometric pixel cubes that scatter on impact.',
    primaryColor: '#3b82f6',
    secondaryColor: '#60a5fa',
    icon: 'voxel',
    particleCount: 56,
  },
  {
    id: 'retro-slime-splat',
    name: 'Toxic Slime Meltdown',
    price: 850,
    badge: 'Bio-slime',
    description: 'Sizzling lime acid globules splatter with bubbling caustic vapor fumes.',
    primaryColor: '#84cc16',
    secondaryColor: '#10b981',
    icon: 'slime',
    particleCount: 48,
  },
  {
    id: 'retro-black-hole',
    name: '16-Bit Cosmic Rift',
    price: 1000,
    badge: 'Cosmic rift',
    description: 'Gravitational accretion disc pulls debris inward before an antimatter rupture.',
    primaryColor: '#8b5cf6',
    secondaryColor: '#c084fc',
    icon: 'void',
    particleCount: 64,
  },
];

export const LEGACY_EFFECT_MAP: Record<string, DeathEffectType> = {
  'cyber-matrix': 'retro-pixel-kaboom',
  'nuclear-supernova': 'retro-pixel-kaboom',
  'neon-skull': 'retro-pixel-skull',
  'void-singularity': 'retro-black-hole',
  'golden-cash-storm': 'retro-coin-jackpot',
  'plasma-storm': 'retro-synth-vector',
  'laser-fireworks': 'retro-comic-boom',
  'bat-swarm': 'retro-arcade-ghost',
};

export function normalizeDeathEffectId(id: string | undefined | null): DeathEffectType {
  if (!id) return 'retro-pixel-kaboom';
  if (LEGACY_EFFECT_MAP[id]) return LEGACY_EFFECT_MAP[id];
  const found = DEATH_EFFECTS.find((e) => e.id === id);
  if (found) return found.id;
  return 'retro-pixel-kaboom';
}

export function getDeathEffectById(id: string): DeathEffectDef {
  const normId = normalizeDeathEffectId(id);
  return DEATH_EFFECTS.find((e) => e.id === normId) || DEATH_EFFECTS[0];
}
