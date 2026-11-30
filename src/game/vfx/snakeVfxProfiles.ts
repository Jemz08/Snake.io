import type { SnakeArchetype } from '../../types';

/**
 * Curated top-down-compatible pixel-art effects sourced from MIT-licensed
 * patch-gg/pixelfx (see src/game/vfx/pixelfx/LICENSE & NOTICE.md).
 */
export type PixelFxId =
  | 'feather-burst'
  | 'sunburst'
  | 'implosion'
  | 'plasma-explosion'
  | 'firework-burst'
  | 'fire-breath'
  | 'snowflake-burst'
  | 'zap-hit'
  | 'dark-explosion'
  | 'poof'
  | 'time-stop'
  | 'mana-burst'
  | 'collect-burst'
  | 'crit-hit';

export type PixelParticleShape =
  | 'pixel'
  | 'spark'
  | 'cross'
  | 'feather'
  | 'ember'
  | 'shard'
  | 'glitch'
  | 'smoke'
  | 'spore'
  | 'bolt'
  | 'droplet'
  | 'clock'
  | 'diamond';

export type AuraStyleId =
  | 'celestial_halo'
  | 'infernal_embers'
  | 'void_singularity'
  | 'mecha_scan'
  | 'draconic_heat'
  | 'cyber_glitch'
  | 'phoenix_plumes'
  | 'frost_rime'
  | 'venom_miasma'
  | 'storm_arcs'
  | 'phantom_wisp'
  | 'vampire_mist'
  | 'chrono_ticks'
  | 'ninja_shadow'
  | 'crystal_prism'
  | 'alien_spores';

export interface PixelFxBinding {
  fxId: PixelFxId;
  /** Dark-to-bright color ramp passed directly to pixelfx recoloring */
  palette: string[];
  /** Optional accent/core/glow/stars override depending on pixelfx module */
  accentPalette?: string[];
  glowColor?: string;
  /** World-space scale multiplier when blitting the baked crisp pixel strip */
  scale: number;
  /** Playback duration in seconds (snappy & competitive — never lingers or clutters) */
  duration: number;
  /** Render layer relative to the snake */
  layer: 'background' | 'world' | 'snake-behind' | 'snake-above' | 'foreground';
  /** Follow snake head while playing */
  attachToSnake?: boolean;
  /** Rotate strip to snake heading angle */
  rotateWithHeading?: boolean;
  /** Peak opacity 0..1 */
  alpha?: number;
}

export interface SnakeVfxProfile {
  archetype: SnakeArchetype;
  auraStyle: AuraStyleId;
  // Core aura colors
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  // Dark-to-bright 7-step pixel-art color ramp
  pixelPalette: string[];
  // Restrained, configurable aura physics & geometry
  auraRadius: number;       // multiplier relative to baseRadius (1.18 - 1.65)
  opacity: number;          // normal movement opacity (0.28 - 0.52, never obscures snake)
  pulseSpeed: number;       // rad/s gentle breathing cadence
  energyFlow: number;       // spine flow speed
  intensity: number;        // baseline intensity multiplier
  // Movement-reactive pixel particle parameters
  particleShape: PixelParticleShape;
  particleSize: number;     // crisp world pixel size (2.5 - 4.5)
  spawnRate: number;        // particles/sec during calm movement (restrained!)
  particleLifetime: number; // seconds (0.22 - 0.55)
  speed: number;            // drift speed away from movement vector
  spread: number;           // angular spread in radians
  trailLength: number;      // boost streak length factor
  // Event-specific pixel-art VFX bindings
  skillFx: PixelFxBinding;
  skillExpireFx: PixelFxBinding;
  deathFx: PixelFxBinding;
  spawnFx: PixelFxBinding;
  boostBurstFx: {
    fxId: PixelFxId;
    palette: string[];
    scale: number;
    duration: number;
    streakColor: string;
    sparkColor: string;
  };
}

export const SNAKE_VFX_PROFILES: Record<SnakeArchetype, SnakeVfxProfile> = {
  angel: {
    archetype: 'angel',
    auraStyle: 'celestial_halo',
    primaryColor: '#FFFDF5',
    secondaryColor: '#FDE68A',
    accentColor: '#F59E0B',
    pixelPalette: ['#4A3F2B', '#8A7448', '#C9A85C', '#F2D479', '#FFF1C2', '#FFFDF4', '#FFFFFF'],
    auraRadius: 1.48,
    opacity: 0.44,
    pulseSpeed: 2.2,
    energyFlow: 1.8,
    intensity: 0.85,
    particleShape: 'feather',
    particleSize: 3.2,
    spawnRate: 4.5,
    particleLifetime: 0.52,
    speed: 22,
    spread: 0.9,
    trailLength: 1.25,
    skillFx: {
      fxId: 'feather-burst',
      palette: ['#574B36', '#9C865A', '#D9BC7A', '#F9E4A7', '#FFF9E6', '#FFFFFF'],
      glowColor: '#FFF0B8',
      scale: 1.05,
      duration: 0.95,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.95,
    },
    skillExpireFx: {
      fxId: 'collect-burst',
      palette: ['#574B36', '#8A7448', '#C9A85C', '#F2D479', '#FFF1C2', '#FFFDF4', '#FFFFFF', '#FFFFFF'],
      scale: 0.72,
      duration: 0.42,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.75,
    },
    deathFx: {
      fxId: 'feather-burst',
      palette: ['#5C503C', '#A69063', '#E3C98A', '#FAEBBE', '#FFFDF4', '#FFFFFF'],
      glowColor: '#FFE89E',
      scale: 1.18,
      duration: 1.05,
      layer: 'world',
      alpha: 0.95,
    },
    spawnFx: {
      fxId: 'sunburst',
      palette: ['#4A3B12', '#8A6B1C', '#C99B2B', '#F2C94C', '#FFE484', '#FFF5C4', '#FFFDF2', '#FFFFFF'],
      scale: 0.88,
      duration: 0.6,
      layer: 'snake-behind',
      attachToSnake: true,
      alpha: 0.85,
    },
    boostBurstFx: {
      fxId: 'collect-burst',
      palette: ['#4A3B12', '#8A6B1C', '#C99B2B', '#F2C94C', '#FFE484', '#FFF5C4', '#FFFDF2', '#FFFFFF'],
      scale: 0.65,
      duration: 0.34,
      streakColor: '#FFF7D6',
      sparkColor: '#FDE047',
    },
  },

  devil: {
    archetype: 'devil',
    auraStyle: 'infernal_embers',
    primaryColor: '#DC2626',
    secondaryColor: '#F97316',
    accentColor: '#1C0A0A',
    pixelPalette: ['#140507', '#3B080D', '#7F1218', '#C81E1E', '#F95316', '#FB923C', '#FEF08A'],
    auraRadius: 1.46,
    opacity: 0.46,
    pulseSpeed: 3.4,
    energyFlow: 2.6,
    intensity: 0.92,
    particleShape: 'ember',
    particleSize: 3.2,
    spawnRate: 5.5,
    particleLifetime: 0.42,
    speed: 30,
    spread: 1.0,
    trailLength: 1.2,
    skillFx: {
      fxId: 'dark-explosion',
      palette: ['#0E0305', '#32070B', '#6B0F15', '#B91C1C', '#EF4444', '#F97316', '#FDE047', '#FFFFFF'],
      scale: 0.92,
      duration: 0.9,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.92,
    },
    skillExpireFx: {
      fxId: 'poof',
      palette: ['#14070A', '#2B1014', '#521A1F', '#8A2B26', '#C84B2A', '#F97316'],
      accentPalette: ['#F97316', '#FDE047', '#FFFFFF'],
      scale: 0.68,
      duration: 0.46,
      layer: 'world',
      alpha: 0.72,
    },
    deathFx: {
      fxId: 'dark-explosion',
      palette: ['#100406', '#3A080C', '#7A1118', '#C81E1E', '#F95316', '#FDBA74', '#FEF08A', '#FFFFFF'],
      scale: 0.96,
      duration: 0.92,
      layer: 'world',
      alpha: 0.95,
    },
    spawnFx: {
      fxId: 'crit-hit',
      palette: ['#1E0509', '#4A0A12', '#8F131D', '#DC2626', '#F97316', '#FBBF24', '#FEF08A', '#FFFFFF'],
      scale: 0.72,
      duration: 0.52,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.88,
    },
    boostBurstFx: {
      fxId: 'crit-hit',
      palette: ['#1E0509', '#4A0A12', '#8F131D', '#DC2626', '#F97316', '#FBBF24', '#FEF08A', '#FFFFFF'],
      scale: 0.54,
      duration: 0.3,
      streakColor: '#EF4444',
      sparkColor: '#FB923C',
    },
  },

  blackhole: {
    archetype: 'blackhole',
    auraStyle: 'void_singularity',
    primaryColor: '#7C3AED',
    secondaryColor: '#312E81',
    accentColor: '#05030B',
    pixelPalette: ['#07040F', '#180D33', '#361E6E', '#6D28D9', '#A78BFA', '#DDD6FE', '#FFFFFF'],
    auraRadius: 1.54,
    opacity: 0.48,
    pulseSpeed: 2.5,
    energyFlow: -2.4, // inward suction flow!
    intensity: 0.9,
    particleShape: 'pixel',
    particleSize: 3.0,
    spawnRate: 5.5,
    particleLifetime: 0.46,
    speed: 26,
    spread: 1.2,
    trailLength: 1.15,
    skillFx: {
      fxId: 'implosion',
      palette: ['#07040F', '#1B0E38', '#3B1E7A', '#7C3AED', '#A78BFA', '#DDD6FE', '#FFFFFF'],
      scale: 0.96,
      duration: 0.85,
      layer: 'world',
      alpha: 0.95,
    },
    skillExpireFx: {
      fxId: 'collect-burst',
      palette: ['#07040F', '#180D33', '#361E6E', '#5B21B6', '#8B5CF6', '#C4B5FD', '#EDE9FE', '#FFFFFF'],
      scale: 0.78,
      duration: 0.44,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.85,
    },
    deathFx: {
      fxId: 'implosion',
      palette: ['#05030A', '#180C30', '#381C70', '#6D28D9', '#A855F7', '#E9D5FF', '#FFFFFF'],
      scale: 1.02,
      duration: 0.95,
      layer: 'world',
      alpha: 0.96,
    },
    spawnFx: {
      fxId: 'implosion',
      palette: ['#07040F', '#1D1040', '#43208A', '#7C3AED', '#C084FC', '#F3E8FF', '#FFFFFF'],
      scale: 0.72,
      duration: 0.56,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.88,
    },
    boostBurstFx: {
      fxId: 'collect-burst',
      palette: ['#07040F', '#180D33', '#361E6E', '#6D28D9', '#8B5CF6', '#C4B5FD', '#EDE9FE', '#FFFFFF'],
      scale: 0.62,
      duration: 0.32,
      streakColor: '#8B5CF6',
      sparkColor: '#DDD6FE',
    },
  },

  robot: {
    archetype: 'robot',
    auraStyle: 'mecha_scan',
    primaryColor: '#38BDF8',
    secondaryColor: '#94A3B8',
    accentColor: '#0284C7',
    pixelPalette: ['#0B1320', '#1B2D47', '#2B4C73', '#38BDF8', '#7DD3FC', '#E0F2FE', '#FFFFFF'],
    auraRadius: 1.42,
    opacity: 0.42,
    pulseSpeed: 3.0,
    energyFlow: 3.1,
    intensity: 0.85,
    particleShape: 'spark',
    particleSize: 2.8,
    spawnRate: 4.8,
    particleLifetime: 0.34,
    speed: 36,
    spread: 0.75,
    trailLength: 1.35,
    skillFx: {
      fxId: 'plasma-explosion',
      palette: ['#0B1424', '#163056', '#1D5CA8', '#38BDF8', '#7DD3FC', '#E0F2FE', '#FFFFFF'],
      accentPalette: ['#1E293B', '#475569', '#94A3B8', '#CBD5E1', '#F8FAFC'],
      scale: 0.84,
      duration: 0.78,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.9,
    },
    skillExpireFx: {
      fxId: 'zap-hit',
      palette: ['#0B1424', '#163056', '#1D5CA8', '#0284C7', '#38BDF8', '#7DD3FC', '#E0F2FE', '#FFFFFF'],
      scale: 0.68,
      duration: 0.4,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.78,
    },
    deathFx: {
      fxId: 'plasma-explosion',
      palette: ['#0D1626', '#1E3A5F', '#2563EB', '#38BDF8', '#93C5FD', '#E0F2FE', '#FFFFFF'],
      accentPalette: ['#1E293B', '#475569', '#94A3B8', '#E2E8F0', '#FFFFFF'],
      scale: 0.92,
      duration: 0.88,
      layer: 'world',
      alpha: 0.94,
    },
    spawnFx: {
      fxId: 'mana-burst',
      palette: ['#0B1320', '#1B2D47', '#2B4C73', '#0284C7', '#38BDF8', '#7DD3FC', '#E0F2FE', '#FFFFFF'],
      scale: 0.76,
      duration: 0.56,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.86,
    },
    boostBurstFx: {
      fxId: 'zap-hit',
      palette: ['#0B1320', '#1B2D47', '#2B4C73', '#0284C7', '#38BDF8', '#7DD3FC', '#E0F2FE', '#FFFFFF'],
      scale: 0.58,
      duration: 0.3,
      streakColor: '#38BDF8',
      sparkColor: '#E2E8F0',
    },
  },

  dragon: {
    archetype: 'dragon',
    auraStyle: 'draconic_heat',
    primaryColor: '#F97316',
    secondaryColor: '#DC2626',
    accentColor: '#FACC15',
    pixelPalette: ['#3A0E08', '#7A1B10', '#C42B16', '#F2561D', '#FF8A2A', '#FFC23D', '#FFF0A6'],
    auraRadius: 1.5,
    opacity: 0.45,
    pulseSpeed: 2.8,
    energyFlow: 2.5,
    intensity: 0.9,
    particleShape: 'ember',
    particleSize: 3.4,
    spawnRate: 5.2,
    particleLifetime: 0.45,
    speed: 28,
    spread: 0.95,
    trailLength: 1.3,
    skillFx: {
      fxId: 'fire-breath',
      palette: ['#4A1712', '#8A1F17', '#C9281F', '#F2561D', '#FF8A2A', '#FFC23D', '#FFE26B', '#FFF3A6', '#FFFFFF'],
      scale: 1.38,
      duration: 1.05,
      layer: 'snake-above',
      attachToSnake: true,
      rotateWithHeading: true,
      alpha: 0.94,
    },
    skillExpireFx: {
      fxId: 'poof',
      palette: ['#2E110E', '#5C2218', '#9A3A20', '#D96528', '#FBBF24', '#FEF08A'],
      accentPalette: ['#F97316', '#FDE047', '#FFFFFF'],
      scale: 0.65,
      duration: 0.44,
      layer: 'world',
      alpha: 0.72,
    },
    deathFx: {
      fxId: 'dark-explosion',
      palette: ['#2B0A07', '#6B140E', '#B91C1C', '#EA580C', '#F97316', '#FACC15', '#FEF08A', '#FFFFFF'],
      scale: 0.95,
      duration: 0.9,
      layer: 'world',
      alpha: 0.95,
    },
    spawnFx: {
      fxId: 'firework-burst',
      palette: ['#4A1208', '#991B1B', '#DC2626', '#F97316', '#FBBF24', '#FEF08A', '#FFFFFF'],
      accentPalette: ['#4A2C08', '#92400E', '#D97706', '#F59E0B', '#FDE047', '#FEF9C3', '#FFFFFF'],
      scale: 0.76,
      duration: 0.6,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.85,
    },
    boostBurstFx: {
      fxId: 'crit-hit',
      palette: ['#3A0E08', '#7A1B10', '#C42B16', '#F2561D', '#FF8A2A', '#FFC23D', '#FFF0A6', '#FFFFFF'],
      scale: 0.58,
      duration: 0.32,
      streakColor: '#F97316',
      sparkColor: '#FDE047',
    },
  },

  cyber: {
    archetype: 'cyber',
    auraStyle: 'cyber_glitch',
    primaryColor: '#06B6D4',
    secondaryColor: '#3B82F6',
    accentColor: '#EC4899',
    pixelPalette: ['#081224', '#102A4F', '#0E5E8A', '#06B6D4', '#22D3EE', '#A5F3FC', '#FFFFFF'],
    auraRadius: 1.44,
    opacity: 0.44,
    pulseSpeed: 3.8,
    energyFlow: 3.4,
    intensity: 0.88,
    particleShape: 'glitch',
    particleSize: 3.0,
    spawnRate: 5.5,
    particleLifetime: 0.34,
    speed: 32,
    spread: 0.85,
    trailLength: 1.3,
    skillFx: {
      fxId: 'plasma-explosion',
      palette: ['#071326', '#0E335C', '#0891B2', '#06B6D4', '#22D3EE', '#A5F3FC', '#FFFFFF'],
      accentPalette: ['#2E0822', '#831843', '#DB2777', '#F472B6', '#FBCFE8'],
      scale: 0.94,
      duration: 0.8,
      layer: 'world',
      alpha: 0.94,
    },
    skillExpireFx: {
      fxId: 'zap-hit',
      palette: ['#071326', '#0E335C', '#0891B2', '#06B6D4', '#22D3EE', '#67E8F9', '#CFFAFE', '#FFFFFF'],
      scale: 0.66,
      duration: 0.36,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.8,
    },
    deathFx: {
      fxId: 'plasma-explosion',
      palette: ['#071326', '#103561', '#0284C7', '#06B6D4', '#67E8F9', '#CFFAFE', '#FFFFFF'],
      accentPalette: ['#3B0728', '#9D174D', '#EC4899', '#F472B6', '#FDF2F8'],
      scale: 0.94,
      duration: 0.88,
      layer: 'world',
      alpha: 0.95,
    },
    spawnFx: {
      fxId: 'mana-burst',
      palette: ['#081224', '#102A4F', '#0E5E8A', '#06B6D4', '#22D3EE', '#67E8F9', '#EC4899', '#FFFFFF'],
      scale: 0.78,
      duration: 0.56,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.88,
    },
    boostBurstFx: {
      fxId: 'collect-burst',
      palette: ['#081224', '#102A4F', '#0E5E8A', '#06B6D4', '#22D3EE', '#67E8F9', '#F472B6', '#FFFFFF'],
      scale: 0.62,
      duration: 0.3,
      streakColor: '#22D3EE',
      sparkColor: '#EC4899',
    },
  },

  phoenix: {
    archetype: 'phoenix',
    auraStyle: 'phoenix_plumes',
    primaryColor: '#F59E0B',
    secondaryColor: '#EF4444',
    accentColor: '#FEF08A',
    pixelPalette: ['#3B0C08', '#8F1D14', '#DC2626', '#F97316', '#FBBF24', '#FEF08A', '#FFFFFF'],
    auraRadius: 1.54,
    opacity: 0.48,
    pulseSpeed: 3.0,
    energyFlow: 2.7,
    intensity: 0.94,
    particleShape: 'feather',
    particleSize: 3.4,
    spawnRate: 5.6,
    particleLifetime: 0.48,
    speed: 28,
    spread: 1.0,
    trailLength: 1.35,
    skillFx: {
      fxId: 'firework-burst',
      palette: ['#4A0C08', '#991B1B', '#DC2626', '#F97316', '#FBBF24', '#FEF08A', '#FFFFFF'],
      accentPalette: ['#4A2C08', '#92400E', '#D97706', '#F59E0B', '#FDE047', '#FEF9C3', '#FFFFFF'],
      scale: 0.98,
      duration: 0.98,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.96,
    },
    skillExpireFx: {
      fxId: 'feather-burst',
      palette: ['#5C1A0C', '#B43814', '#EA580C', '#F59E0B', '#FDE047', '#FFFBEB'],
      glowColor: '#FBBF24',
      scale: 0.82,
      duration: 0.62,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.85,
    },
    deathFx: {
      fxId: 'feather-burst',
      palette: ['#5C1A0C', '#B43814', '#EA580C', '#F97316', '#FDE047', '#FFFFFF'],
      glowColor: '#F97316',
      scale: 1.15,
      duration: 1.0,
      layer: 'world',
      alpha: 0.96,
    },
    spawnFx: {
      fxId: 'firework-burst',
      palette: ['#4A0C08', '#991B1B', '#EA580C', '#F97316', '#FBBF24', '#FEF08A', '#FFFFFF'],
      accentPalette: ['#4A2C08', '#92400E', '#D97706', '#F59E0B', '#FDE047', '#FEF9C3', '#FFFFFF'],
      scale: 0.82,
      duration: 0.62,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.9,
    },
    boostBurstFx: {
      fxId: 'crit-hit',
      palette: ['#4A0C08', '#991B1B', '#DC2626', '#F97316', '#FBBF24', '#FDE047', '#FEF9C3', '#FFFFFF'],
      scale: 0.6,
      duration: 0.34,
      streakColor: '#FBBF24',
      sparkColor: '#EF4444',
    },
  },

  frost: {
    archetype: 'frost',
    auraStyle: 'frost_rime',
    primaryColor: '#7DD3FC',
    secondaryColor: '#38BDF8',
    accentColor: '#F0F9FF',
    pixelPalette: ['#111D3B', '#1C366B', '#2460A8', '#38BDF8', '#7DD3FC', '#DCF5FF', '#FFFFFF'],
    auraRadius: 1.48,
    opacity: 0.44,
    pulseSpeed: 2.0,
    energyFlow: 1.6,
    intensity: 0.86,
    particleShape: 'cross',
    particleSize: 3.2,
    spawnRate: 4.8,
    particleLifetime: 0.54,
    speed: 20,
    spread: 1.1,
    trailLength: 1.18,
    skillFx: {
      fxId: 'snowflake-burst',
      palette: ['#151A3D', '#212F6B', '#2C58AA', '#3A8BD8', '#62C8F4', '#A6ECFF', '#DCFBFF', '#FFFFFF'],
      scale: 1.25,
      duration: 1.0,
      layer: 'world',
      alpha: 0.94,
    },
    skillExpireFx: {
      fxId: 'collect-burst',
      palette: ['#151A3D', '#212F6B', '#2C58AA', '#38BDF8', '#7DD3FC', '#BAE6FD', '#F0F9FF', '#FFFFFF'],
      scale: 0.72,
      duration: 0.42,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.78,
    },
    deathFx: {
      fxId: 'snowflake-burst',
      palette: ['#151A3D', '#212F6B', '#2C58AA', '#38BDF8', '#7DD3FC', '#BAE6FD', '#E0F2FE', '#FFFFFF'],
      scale: 1.22,
      duration: 0.96,
      layer: 'world',
      alpha: 0.96,
    },
    spawnFx: {
      fxId: 'snowflake-burst',
      palette: ['#151A3D', '#212F6B', '#2C58AA', '#38BDF8', '#7DD3FC', '#BAE6FD', '#F0F9FF', '#FFFFFF'],
      scale: 0.85,
      duration: 0.58,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.88,
    },
    boostBurstFx: {
      fxId: 'collect-burst',
      palette: ['#151A3D', '#212F6B', '#2C58AA', '#38BDF8', '#7DD3FC', '#BAE6FD', '#F0F9FF', '#FFFFFF'],
      scale: 0.62,
      duration: 0.34,
      streakColor: '#BAE6FD',
      sparkColor: '#FFFFFF',
    },
  },

  venom: {
    archetype: 'venom',
    auraStyle: 'venom_miasma',
    primaryColor: '#84CC16',
    secondaryColor: '#22C55E',
    accentColor: '#14532D',
    pixelPalette: ['#0B1A0B', '#143814', '#1E611A', '#3B9E1D', '#84CC16', '#BEF264', '#ECFCCB'],
    auraRadius: 1.44,
    opacity: 0.44,
    pulseSpeed: 2.6,
    energyFlow: 2.0,
    intensity: 0.86,
    particleShape: 'droplet',
    particleSize: 3.2,
    spawnRate: 5.0,
    particleLifetime: 0.48,
    speed: 22,
    spread: 1.0,
    trailLength: 1.15,
    skillFx: {
      fxId: 'poof',
      palette: ['#0B1F0C', '#164218', '#2E7D20', '#65A30D', '#A3E635', '#ECFCCB'],
      accentPalette: ['#84CC16', '#D9F99D', '#FFFFFF'],
      scale: 1.12,
      duration: 0.88,
      layer: 'world',
      alpha: 0.92,
    },
    skillExpireFx: {
      fxId: 'collect-burst',
      palette: ['#0B1F0C', '#164218', '#2E7D20', '#4D7C0F', '#84CC16', '#BEF264', '#ECFCCB', '#FFFFFF'],
      scale: 0.68,
      duration: 0.4,
      layer: 'world',
      alpha: 0.78,
    },
    deathFx: {
      fxId: 'poof',
      palette: ['#0A1C0B', '#143D16', '#2B7A1E', '#65A30D', '#A3E635', '#D9F99D'],
      accentPalette: ['#84CC16', '#BEF264', '#FFFFFF'],
      scale: 1.24,
      duration: 0.94,
      layer: 'world',
      alpha: 0.95,
    },
    spawnFx: {
      fxId: 'poof',
      palette: ['#0A1C0B', '#143D16', '#2B7A1E', '#65A30D', '#A3E635', '#ECFCCB'],
      accentPalette: ['#84CC16', '#D9F99D', '#FFFFFF'],
      scale: 0.82,
      duration: 0.56,
      layer: 'snake-behind',
      attachToSnake: true,
      alpha: 0.86,
    },
    boostBurstFx: {
      fxId: 'collect-burst',
      palette: ['#0B1F0C', '#164218', '#2E7D20', '#4D7C0F', '#84CC16', '#BEF264', '#ECFCCB', '#FFFFFF'],
      scale: 0.6,
      duration: 0.32,
      streakColor: '#84CC16',
      sparkColor: '#D9F99D',
    },
  },

  storm: {
    archetype: 'storm',
    auraStyle: 'storm_arcs',
    primaryColor: '#38BDF8',
    secondaryColor: '#2563EB',
    accentColor: '#FFFFFF',
    pixelPalette: ['#070D29', '#122466', '#1D4ED8', '#3B82F6', '#38BDF8', '#BAE6FD', '#FFFFFF'],
    auraRadius: 1.52,
    opacity: 0.46,
    pulseSpeed: 4.5,
    energyFlow: 3.8,
    intensity: 0.92,
    particleShape: 'bolt',
    particleSize: 3.2,
    spawnRate: 5.5,
    particleLifetime: 0.3,
    speed: 42,
    spread: 1.15,
    trailLength: 1.35,
    skillFx: {
      fxId: 'zap-hit',
      palette: ['#070D29', '#122466', '#1D4ED8', '#2563EB', '#38BDF8', '#7DD3FC', '#E0F2FE', '#FFFFFF'],
      scale: 1.24,
      duration: 0.72,
      layer: 'world',
      alpha: 0.96,
    },
    skillExpireFx: {
      fxId: 'zap-hit',
      palette: ['#070D29', '#122466', '#1D4ED8', '#2563EB', '#38BDF8', '#7DD3FC', '#E0F2FE', '#FFFFFF'],
      scale: 0.72,
      duration: 0.36,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.8,
    },
    deathFx: {
      fxId: 'plasma-explosion',
      palette: ['#070D29', '#152A75', '#1D4ED8', '#38BDF8', '#93C5FD', '#E0F2FE', '#FFFFFF'],
      accentPalette: ['#0C1938', '#1E40AF', '#38BDF8', '#BAE6FD', '#FFFFFF'],
      scale: 0.96,
      duration: 0.88,
      layer: 'world',
      alpha: 0.96,
    },
    spawnFx: {
      fxId: 'zap-hit',
      palette: ['#070D29', '#122466', '#1D4ED8', '#2563EB', '#38BDF8', '#7DD3FC', '#E0F2FE', '#FFFFFF'],
      scale: 0.9,
      duration: 0.52,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.9,
    },
    boostBurstFx: {
      fxId: 'zap-hit',
      palette: ['#070D29', '#122466', '#1D4ED8', '#2563EB', '#38BDF8', '#7DD3FC', '#E0F2FE', '#FFFFFF'],
      scale: 0.64,
      duration: 0.28,
      streakColor: '#38BDF8',
      sparkColor: '#FFFFFF',
    },
  },

  phantom: {
    archetype: 'phantom',
    auraStyle: 'phantom_wisp',
    primaryColor: '#A855F7',
    secondaryColor: '#D8B4FE',
    accentColor: '#0F081C',
    pixelPalette: ['#0B0617', '#20113B', '#45227A', '#7E22CE', '#A855F7', '#D8B4FE', '#F3E8FF'],
    auraRadius: 1.5,
    opacity: 0.42,
    pulseSpeed: 2.3,
    energyFlow: 1.9,
    intensity: 0.84,
    particleShape: 'smoke',
    particleSize: 3.4,
    spawnRate: 4.8,
    particleLifetime: 0.52,
    speed: 20,
    spread: 1.05,
    trailLength: 1.25,
    skillFx: {
      fxId: 'dark-explosion',
      palette: ['#090512', '#1C0F36', '#3B1D6E', '#6B21A8', '#9333EA', '#C084FC', '#E9D5FF', '#FFFFFF'],
      scale: 0.86,
      duration: 0.86,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.9,
    },
    skillExpireFx: {
      fxId: 'poof',
      palette: ['#0D071A', '#261447', '#4C258A', '#7E22CE', '#C084FC', '#F3E8FF'],
      accentPalette: ['#C084FC', '#E9D5FF', '#FFFFFF'],
      scale: 0.72,
      duration: 0.46,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.78,
    },
    deathFx: {
      fxId: 'dark-explosion',
      palette: ['#080410', '#1B0E33', '#3D1D70', '#6D28D9', '#A855F7', '#D8B4FE', '#F3E8FF', '#FFFFFF'],
      scale: 0.94,
      duration: 0.92,
      layer: 'world',
      alpha: 0.95,
    },
    spawnFx: {
      fxId: 'poof',
      palette: ['#0D071A', '#261447', '#4C258A', '#7E22CE', '#C084FC', '#F3E8FF'],
      accentPalette: ['#A855F7', '#E9D5FF', '#FFFFFF'],
      scale: 0.84,
      duration: 0.56,
      layer: 'snake-behind',
      attachToSnake: true,
      alpha: 0.85,
    },
    boostBurstFx: {
      fxId: 'collect-burst',
      palette: ['#0B0617', '#20113B', '#45227A', '#7E22CE', '#A855F7', '#D8B4FE', '#F3E8FF', '#FFFFFF'],
      scale: 0.6,
      duration: 0.34,
      streakColor: '#C084FC',
      sparkColor: '#E9D5FF',
    },
  },

  vampire: {
    archetype: 'vampire',
    auraStyle: 'vampire_mist',
    primaryColor: '#E11D48',
    secondaryColor: '#881337',
    accentColor: '#120408',
    pixelPalette: ['#120308', '#380716', '#6E0C27', '#BE123C', '#E11D48', '#FB7185', '#FFE4E6'],
    auraRadius: 1.48,
    opacity: 0.46,
    pulseSpeed: 2.9,
    energyFlow: 2.3,
    intensity: 0.88,
    particleShape: 'droplet',
    particleSize: 3.2,
    spawnRate: 5.0,
    particleLifetime: 0.44,
    speed: 26,
    spread: 1.0,
    trailLength: 1.25,
    skillFx: {
      fxId: 'dark-explosion',
      palette: ['#120307', '#380714', '#6E0B22', '#9F1239', '#E11D48', '#FB7185', '#FDA4AF', '#FFE4E6'],
      scale: 0.88,
      duration: 0.88,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.92,
    },
    skillExpireFx: {
      fxId: 'poof',
      palette: ['#140408', '#380915', '#6B0F26', '#9F1239', '#E11D48', '#FDA4AF'],
      accentPalette: ['#E11D48', '#FB7185', '#FFE4E6'],
      scale: 0.68,
      duration: 0.44,
      layer: 'world',
      alpha: 0.76,
    },
    deathFx: {
      fxId: 'dark-explosion',
      palette: ['#100206', '#330612', '#660A20', '#9F1239', '#E11D48', '#FB7185', '#FECDD3', '#FFFFFF'],
      scale: 0.96,
      duration: 0.92,
      layer: 'world',
      alpha: 0.96,
    },
    spawnFx: {
      fxId: 'poof',
      palette: ['#140408', '#380915', '#6B0F26', '#9F1239', '#E11D48', '#FDA4AF'],
      accentPalette: ['#E11D48', '#FB7185', '#FFFFFF'],
      scale: 0.84,
      duration: 0.56,
      layer: 'snake-behind',
      attachToSnake: true,
      alpha: 0.88,
    },
    boostBurstFx: {
      fxId: 'crit-hit',
      palette: ['#120308', '#380716', '#6E0C27', '#9F1239', '#E11D48', '#FB7185', '#FDA4AF', '#FFFFFF'],
      scale: 0.56,
      duration: 0.32,
      streakColor: '#E11D48',
      sparkColor: '#FDA4AF',
    },
  },

  chrono: {
    archetype: 'chrono',
    auraStyle: 'chrono_ticks',
    primaryColor: '#F59E0B',
    secondaryColor: '#22D3EE',
    accentColor: '#1E3A8A',
    pixelPalette: ['#0B1736', '#16356B', '#1C6E8C', '#22D3EE', '#F59E0B', '#FDE047', '#FFFFFF'],
    auraRadius: 1.54,
    opacity: 0.44,
    pulseSpeed: 2.0,
    energyFlow: 1.5,
    intensity: 0.88,
    particleShape: 'clock',
    particleSize: 3.0,
    spawnRate: 4.5,
    particleLifetime: 0.5,
    speed: 18,
    spread: 1.1,
    trailLength: 1.25,
    skillFx: {
      fxId: 'time-stop',
      palette: ['#0B1736', '#16356B', '#1C6E8C', '#22D3EE', '#D97706', '#FBBF24', '#FEF08A', '#FFFFFF'],
      scale: 1.12,
      duration: 1.05,
      layer: 'world',
      alpha: 0.94,
    },
    skillExpireFx: {
      fxId: 'mana-burst',
      palette: ['#0B1736', '#16356B', '#1C6E8C', '#22D3EE', '#F59E0B', '#FDE047', '#FEF9C3', '#FFFFFF'],
      scale: 0.72,
      duration: 0.44,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.82,
    },
    deathFx: {
      fxId: 'time-stop',
      palette: ['#0B1736', '#16356B', '#1C6E8C', '#22D3EE', '#F59E0B', '#FDE047', '#FEF9C3', '#FFFFFF'],
      scale: 1.05,
      duration: 0.95,
      layer: 'world',
      alpha: 0.95,
    },
    spawnFx: {
      fxId: 'mana-burst',
      palette: ['#0B1736', '#16356B', '#1C6E8C', '#22D3EE', '#F59E0B', '#FDE047', '#FEF9C3', '#FFFFFF'],
      scale: 0.78,
      duration: 0.58,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.88,
    },
    boostBurstFx: {
      fxId: 'collect-burst',
      palette: ['#0B1736', '#16356B', '#1C6E8C', '#22D3EE', '#F59E0B', '#FDE047', '#FEF9C3', '#FFFFFF'],
      scale: 0.62,
      duration: 0.34,
      streakColor: '#FBBF24',
      sparkColor: '#22D3EE',
    },
  },

  ninja: {
    archetype: 'ninja',
    auraStyle: 'ninja_shadow',
    primaryColor: '#475569',
    secondaryColor: '#0F172A',
    accentColor: '#DC2626',
    pixelPalette: ['#090B10', '#181D29', '#2E3647', '#4B556B', '#7B879E', '#DC2626', '#F8FAFC'],
    auraRadius: 1.38,
    opacity: 0.38,
    pulseSpeed: 3.2,
    energyFlow: 2.8,
    intensity: 0.8,
    particleShape: 'smoke',
    particleSize: 3.0,
    spawnRate: 4.2,
    particleLifetime: 0.36,
    speed: 30,
    spread: 0.7,
    trailLength: 1.4,
    skillFx: {
      fxId: 'poof',
      palette: ['#090B10', '#1A1F2B', '#333C4F', '#525F78', '#8795AE', '#DC2626'],
      accentPalette: ['#DC2626', '#F87171', '#FFFFFF'],
      scale: 1.15,
      duration: 0.78,
      layer: 'world',
      alpha: 0.94,
    },
    skillExpireFx: {
      fxId: 'poof',
      palette: ['#090B10', '#1A1F2B', '#333C4F', '#525F78', '#8795AE', '#CBD5E1'],
      accentPalette: ['#DC2626', '#E2E8F0', '#FFFFFF'],
      scale: 0.68,
      duration: 0.42,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.75,
    },
    deathFx: {
      fxId: 'poof',
      palette: ['#090B10', '#1A1F2B', '#333C4F', '#525F78', '#94A3B8', '#DC2626'],
      accentPalette: ['#DC2626', '#F87171', '#FFFFFF'],
      scale: 1.24,
      duration: 0.86,
      layer: 'world',
      alpha: 0.96,
    },
    spawnFx: {
      fxId: 'poof',
      palette: ['#090B10', '#1A1F2B', '#333C4F', '#525F78', '#94A3B8', '#E2E8F0'],
      accentPalette: ['#DC2626', '#F87171', '#FFFFFF'],
      scale: 0.84,
      duration: 0.52,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.9,
    },
    boostBurstFx: {
      fxId: 'crit-hit',
      palette: ['#090B10', '#1A1F2B', '#333C4F', '#64748B', '#DC2626', '#F87171', '#FECACA', '#FFFFFF'],
      scale: 0.52,
      duration: 0.28,
      streakColor: '#94A3B8',
      sparkColor: '#DC2626',
    },
  },

  crystal: {
    archetype: 'crystal',
    auraStyle: 'crystal_prism',
    primaryColor: '#22D3EE',
    secondaryColor: '#F472B6',
    accentColor: '#C084FC',
    pixelPalette: ['#151038', '#3B1D70', '#0E7490', '#22D3EE', '#C084FC', '#F472B6', '#FFFFFF'],
    auraRadius: 1.48,
    opacity: 0.44,
    pulseSpeed: 2.4,
    energyFlow: 2.0,
    intensity: 0.88,
    particleShape: 'diamond',
    particleSize: 3.2,
    spawnRate: 4.8,
    particleLifetime: 0.48,
    speed: 24,
    spread: 1.0,
    trailLength: 1.22,
    skillFx: {
      fxId: 'mana-burst',
      palette: ['#151038', '#3B1D70', '#0E7490', '#22D3EE', '#C084FC', '#F472B6', '#FBCFE8', '#FFFFFF'],
      scale: 0.96,
      duration: 0.84,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.94,
    },
    skillExpireFx: {
      fxId: 'collect-burst',
      palette: ['#151038', '#3B1D70', '#0E7490', '#22D3EE', '#C084FC', '#F472B6', '#FBCFE8', '#FFFFFF'],
      scale: 0.72,
      duration: 0.42,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.82,
    },
    deathFx: {
      fxId: 'snowflake-burst',
      palette: ['#151038', '#3B1D70', '#0E7490', '#22D3EE', '#C084FC', '#F472B6', '#FCE7F3', '#FFFFFF'],
      scale: 1.22,
      duration: 0.94,
      layer: 'world',
      alpha: 0.96,
    },
    spawnFx: {
      fxId: 'sunburst',
      palette: ['#151038', '#3B1D70', '#0E7490', '#22D3EE', '#C084FC', '#F472B6', '#FCE7F3', '#FFFFFF'],
      scale: 0.82,
      duration: 0.56,
      layer: 'snake-behind',
      attachToSnake: true,
      alpha: 0.88,
    },
    boostBurstFx: {
      fxId: 'collect-burst',
      palette: ['#151038', '#3B1D70', '#0E7490', '#22D3EE', '#C084FC', '#F472B6', '#FCE7F3', '#FFFFFF'],
      scale: 0.64,
      duration: 0.34,
      streakColor: '#67E8F9',
      sparkColor: '#F472B6',
    },
  },

  alien: {
    archetype: 'alien',
    auraStyle: 'alien_spores',
    primaryColor: '#A3E635',
    secondaryColor: '#2DD4BF',
    accentColor: '#C026D3',
    pixelPalette: ['#0A1C16', '#114038', '#147A5E', '#2DD4BF', '#A3E635', '#E9FF99', '#FFFFFF'],
    auraRadius: 1.52,
    opacity: 0.46,
    pulseSpeed: 2.7,
    energyFlow: -2.0,
    intensity: 0.9,
    particleShape: 'spore',
    particleSize: 3.3,
    spawnRate: 5.2,
    particleLifetime: 0.5,
    speed: 24,
    spread: 1.15,
    trailLength: 1.2,
    skillFx: {
      fxId: 'implosion',
      palette: ['#071C16', '#114A3B', '#0D9488', '#2DD4BF', '#A3E635', '#E9FF99', '#FFFFFF'],
      scale: 0.98,
      duration: 0.88,
      layer: 'world',
      alpha: 0.94,
    },
    skillExpireFx: {
      fxId: 'collect-burst',
      palette: ['#071C16', '#114A3B', '#0D9488', '#2DD4BF', '#A3E635', '#D9F99D', '#ECFCCB', '#FFFFFF'],
      scale: 0.74,
      duration: 0.44,
      layer: 'world',
      alpha: 0.8,
    },
    deathFx: {
      fxId: 'implosion',
      palette: ['#091A16', '#164E3F', '#0F766E', '#2DD4BF', '#A3E635', '#D9F99D', '#FFFFFF'],
      scale: 1.0,
      duration: 0.92,
      layer: 'world',
      alpha: 0.96,
    },
    spawnFx: {
      fxId: 'mana-burst',
      palette: ['#071C16', '#114A3B', '#0D9488', '#2DD4BF', '#A3E635', '#D9F99D', '#E879F9', '#FFFFFF'],
      scale: 0.8,
      duration: 0.58,
      layer: 'snake-above',
      attachToSnake: true,
      alpha: 0.88,
    },
    boostBurstFx: {
      fxId: 'collect-burst',
      palette: ['#071C16', '#114A3B', '#0D9488', '#2DD4BF', '#A3E635', '#D9F99D', '#E879F9', '#FFFFFF'],
      scale: 0.62,
      duration: 0.34,
      streakColor: '#A3E635',
      sparkColor: '#2DD4BF',
    },
  },
};

export function getSnakeVfxProfile(archetype?: SnakeArchetype | string): SnakeVfxProfile {
  const key = (archetype === 'void' ? 'blackhole' : archetype) as SnakeArchetype;
  return SNAKE_VFX_PROFILES[key] || SNAKE_VFX_PROFILES.cyber;
}

/** Generate a clean 8-step pixel-art ramp from any orb hex color for collect-burst recoloring. */
export function buildOrbPixelPalette(hexColor: string): string[] {
  const clean = (hexColor || '#38BDF8').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  const r = Number.isNaN(num) ? 56 : (num >> 16) & 255;
  const g = Number.isNaN(num) ? 189 : (num >> 8) & 255;
  const b = Number.isNaN(num) ? 248 : num & 255;

  const toHex = (rr: number, gg: number, bb: number) =>
    '#' +
    [rr, gg, bb]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('');

  return [
    toHex(r * 0.14, g * 0.14, b * 0.18),
    toHex(r * 0.3, g * 0.3, b * 0.35),
    toHex(r * 0.52, g * 0.52, b * 0.56),
    toHex(r * 0.78, g * 0.78, b * 0.8),
    toHex(r, g, b),
    toHex(r + (255 - r) * 0.42, g + (255 - g) * 0.42, b + (255 - b) * 0.42),
    toHex(r + (255 - r) * 0.76, g + (255 - g) * 0.76, b + (255 - b) * 0.76),
    '#ffffff',
  ];
}
