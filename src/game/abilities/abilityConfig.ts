import { SkillIconKey, SnakeArchetype } from '../../types';

export interface AbilityBalanceParams {
  cooldown: number;      // Seconds before skill can be activated again
  duration: number;      // Active skill window in seconds
  range: number;         // Reach / dash / blink / cone distance (px)
  radius: number;        // Effect radius (px)
  strength: number;      // Primary magnitude (damage/sec, speed mult, slow factor, pull force)
  secondaryStrength?: number; // Secondary parameter (knockback, overheat duration, shield charges, etc.)
  telegraphDelay?: number;    // Warning time (s) before high-impact effect fires
}

export interface SnakeAbilityConfig {
  archetype: SnakeArchetype;
  snakeName: string;
  role: string;
  iconKey: SkillIconKey;
  badge: string;
  themeColor: string;
  glowColor: string;
  // Exact Signature Skill Identity
  activeName: string;
  activeShortDesc: string;
  activeDesc: string;
  counterplay: string;
  // Passive Trait
  passiveName: string;
  passiveDesc: string;
  // Tunable Balance Parameters
  params: AbilityBalanceParams;
}

export const SNAKE_ABILITY_CONFIGS: Record<SnakeArchetype, SnakeAbilityConfig> = {
  angel: {
    archetype: 'angel',
    snakeName: 'Seraphim Angel',
    role: 'Graceful Striker',
    iconKey: 'angel_dash',
    badge: 'Mobility',
    themeColor: '#facc15',
    glowColor: '#fef08a',
    activeName: 'Celestial Dash',
    activeShortDesc: 'Radiant forward glide with brief body-graze protection',
    activeDesc: 'Surges forward along a radiant arc at 1.9× speed for 1.1s, gliding safely past glancing body grazes to cut off rivals.',
    counterplay: 'Locked to a wide turning arc during dash; sidestep perpendicular to its glide line.',
    passiveName: 'Grace',
    passiveDesc: 'Regenerates +5 HP/s after 3s without taking hazard or skill damage.',
    params: {
      cooldown: 11,
      duration: 1.1,
      range: 280,
      radius: 42,
      strength: 1.9, // speed multiplier
      secondaryStrength: 0.45, // turn rate multiplier during glide
    },
  },
  devil: {
    archetype: 'devil',
    snakeName: 'Infernal Devil',
    role: 'High-Risk Aggressor',
    iconKey: 'devil_rage',
    badge: 'Offense',
    themeColor: '#ef4444',
    glowColor: '#f87171',
    activeName: 'Infernal Rage',
    activeShortDesc: 'Scorching speed & razor turning at a slight mass cost',
    activeDesc: 'Ignites a furious crimson aura for 4.0s (+22% speed, +35% turn agility, scorching close-range heat) while burning 1.1 mass/s.',
    counterplay: 'Drains length while active; kite wide until the rage burns out.',
    passiveName: 'Soul Harvest',
    passiveDesc: 'Each elimination extends boost efficiency and grants +8% bonus score & skill power.',
    params: {
      cooldown: 14,
      duration: 4.0,
      range: 145,
      radius: 135,
      strength: 1.22, // speed mult
      secondaryStrength: 32, // scorch dmg/s in tight aura
    },
  },
  blackhole: {
    archetype: 'blackhole',
    snakeName: 'Void Serpent',
    role: 'Spatial Trickster',
    iconKey: 'void_blink',
    badge: 'Warp',
    themeColor: '#a855f7',
    glowColor: '#c084fc',
    activeName: 'Void Blink',
    activeShortDesc: 'Telegraphed short-range warp through threats & walls',
    activeDesc: 'Opens a brief 0.16s spatial rift and blinks 240px ahead, threading past obstacles and enemy coils cleanly.',
    counterplay: 'Exit portal glimmers 0.16s before arrival; cut across the exit vector.',
    passiveName: 'Event Horizon',
    passiveDesc: 'Passively pulls nearby orbs within +45px gently toward the head.',
    params: {
      cooldown: 12,
      duration: 0.55,
      range: 240,
      radius: 75,
      strength: 240, // blink distance
      telegraphDelay: 0.16,
    },
  },
  robot: {
    archetype: 'robot',
    snakeName: 'Robot Titan',
    role: 'Burst Engine',
    iconKey: 'robot_overdrive',
    badge: 'Turbo',
    themeColor: '#38bdf8',
    glowColor: '#7dd3fc',
    activeName: 'Overdrive',
    activeShortDesc: 'Turbo speed, tight turns & orb magnet, then 1.4s vent',
    activeDesc: 'Supercharges drive thrusters for 3.4s (+32% speed, +30% turn response, +95px orb suction), followed by a 1.4s cooling vent (-20% speed).',
    counterplay: 'Punish during the visible steam-venting cooldown right after Overdrive ends.',
    passiveName: 'Nanite Frame',
    passiveDesc: 'Restores +10 HP every 4.5s and resists knockback by 30%.',
    params: {
      cooldown: 14,
      duration: 3.4,
      range: 140,
      radius: 115,
      strength: 1.32, // speed mult
      secondaryStrength: 1.4, // overheat seconds
    },
  },
  dragon: {
    archetype: 'dragon',
    snakeName: 'Emerald Dragon',
    role: 'Zone Sweeper',
    iconKey: 'dragon_breath',
    badge: 'Cone',
    themeColor: '#10b981',
    glowColor: '#6ee7b7',
    activeName: 'Dragon Breath',
    activeShortDesc: 'Sweeping emerald fire cone that scorches & pushes rivals',
    activeDesc: 'Breathes a 220px emerald-gold fire cone ahead for 2.6s, scorching rival snakes and knocking heads off-course.',
    counterplay: 'Narrow frontal 42° cone — flank the sides or dive behind the neck.',
    passiveName: 'Draconic Scales',
    passiveDesc: 'Takes 35% less damage from elemental trails and ability impacts.',
    params: {
      cooldown: 13,
      duration: 2.6,
      range: 220,
      radius: 42, // degrees half-cone
      strength: 58, // dmg per sec
      secondaryStrength: 2.2, // pushback force
    },
  },
  cyber: {
    archetype: 'cyber',
    snakeName: 'Cyber Viper',
    role: 'Disruptor',
    iconKey: 'cyber_pulse',
    badge: 'EMP',
    themeColor: '#06b6d4',
    glowColor: '#67e8f9',
    activeName: 'Pulse Wave',
    activeShortDesc: 'Expanding EMP shock ring that shoves & scrambles foes',
    activeDesc: 'Emits a 260px radial EMP pulse that pushes nearby rivals outward, cancels enemy boosts, and dampens their turn control for 1.6s.',
    counterplay: 'Short 0.55s radial wave — bait the pulse before committing to a close coil.',
    passiveName: 'Neural Reflex',
    passiveDesc: 'Tighter baseline turning agility (+14% turn speed) for crisp micro-dodges.',
    params: {
      cooldown: 12,
      duration: 0.6,
      range: 260,
      radius: 260,
      strength: 92, // radial knockback
      secondaryStrength: 1.6, // EMP disrupt seconds
    },
  },
  phoenix: {
    archetype: 'phoenix',
    snakeName: 'Solar Phoenix',
    role: 'Second-Chance Anchor',
    iconKey: 'phoenix_rebirth',
    badge: 'Revive',
    themeColor: '#f97316',
    glowColor: '#fbbf24',
    activeName: 'Rebirth',
    activeShortDesc: 'Solar flare wave + 1x automatic fatal-crash revival',
    activeDesc: 'Unleashes a cleansing solar flare (200px pushback, clears nearby hazards) while empowering an automatic once-per-match Rebirth on fatal death.',
    counterplay: 'Rebirth triggers only once per match and returns at 65% length.',
    passiveName: 'Cinder Wake',
    passiveDesc: 'Leaves warm fading embers while boosting that deter tight tail-following.',
    params: {
      cooldown: 16,
      duration: 2.4,
      range: 200,
      radius: 200,
      strength: 45, // flare damage
      secondaryStrength: 105, // radial pushback
    },
  },
  frost: {
    archetype: 'frost',
    snakeName: 'Glacial Frost',
    role: 'Area Controller',
    iconKey: 'frost_field',
    badge: 'Zone',
    themeColor: '#38bdf8',
    glowColor: '#bae6fd',
    activeName: 'Frost Field',
    activeShortDesc: 'Anchored cryo zone that chills & slows rival movement',
    activeDesc: 'Crystallizes a 210px Frost Field on the arena floor for 4.5s, slowing enemy snakes inside by 42% while Frost keeps full traction.',
    counterplay: 'Anchored to one spot — route around the visible frosted perimeter.',
    passiveName: 'Permafrost Grip',
    passiveDesc: 'Immune to chill slows and maintains tight control on sharp turns.',
    params: {
      cooldown: 14,
      duration: 4.5,
      range: 210,
      radius: 210,
      strength: 0.42, // slow percentage
    },
  },
  venom: {
    archetype: 'venom',
    snakeName: 'Toxic Venom',
    role: 'Anti-Chaser',
    iconKey: 'venom_trail',
    badge: 'Hazard',
    themeColor: '#84cc16',
    glowColor: '#a3e635',
    activeName: 'Toxic Trail',
    activeShortDesc: 'Dense corrosive venom pools behind tail that drain foes',
    activeDesc: 'Overpressurizes venom sacs for 4.2s, laying thick corrosive pools (5.0s lifetime) that poison chasers, drain mass, and disrupt boost.',
    counterplay: 'Never chase directly behind Venom’s tail; cut across from the front.',
    passiveName: 'Caustic Immunity',
    passiveDesc: 'Takes no damage from venom pools and drops light toxin spores when boosting.',
    params: {
      cooldown: 13,
      duration: 4.2,
      range: 180,
      radius: 30, // each venom pool radius
      strength: 22, // poison dmg/s
      secondaryStrength: 5.0, // pool lifetime
    },
  },
  storm: {
    archetype: 'storm',
    snakeName: 'Thunder Storm',
    role: 'Precision Skillshot',
    iconKey: 'storm_strike',
    badge: 'Strike',
    themeColor: '#3b82f6',
    glowColor: '#60a5fa',
    activeName: 'Thunder Strike',
    activeShortDesc: 'Telegraphed lightning bolt that shocks & stalls rivals',
    activeDesc: 'Marks a target zone ahead (0.52s crackling telegraph) before slamming a bolt that deals burst shock damage and stuns rival steering for 0.85s.',
    counterplay: 'Bright 0.52s ground ring telegraphs the exact strike zone — boost out before impact.',
    passiveName: 'Static Arc',
    passiveDesc: 'Boosting builds static sparks that gently speed orb collection.',
    params: {
      cooldown: 12,
      duration: 1.0,
      range: 220,
      radius: 105,
      strength: 62, // strike damage
      secondaryStrength: 0.85, // shock stun duration
      telegraphDelay: 0.52,
    },
  },
  phantom: {
    archetype: 'phantom',
    snakeName: 'Shadow Phantom',
    role: 'Escape Artist',
    iconKey: 'phantom_phase',
    badge: 'Intangible',
    themeColor: '#818cf8',
    glowColor: '#c7d2fe',
    activeName: 'Phase Shift',
    activeShortDesc: 'Turn ethereal to pass through bodies & stone barriers',
    activeDesc: 'Shifts into the spectral plane for 2.6s, gliding safely through rival snake bodies and arena obstacles with +15% speed.',
    counterplay: 'Flickers brightly 0.6s before solidifying — intercept the exit line.',
    passiveName: 'Spectral Drift',
    passiveDesc: 'Smoother recovery after sharp turns and quiet low-profile boost wake.',
    params: {
      cooldown: 14,
      duration: 2.6,
      range: 0,
      radius: 40,
      strength: 1.15, // speed mult while phased
    },
  },
  vampire: {
    archetype: 'vampire',
    snakeName: 'Crimson Vampire',
    role: 'Relentless Hunter',
    iconKey: 'vampire_hunt',
    badge: 'Pursuit',
    themeColor: '#dc2626',
    glowColor: '#f87171',
    activeName: 'Blood Hunt',
    activeShortDesc: 'Locks onto nearest prey for pursuit speed & mass siphon',
    activeDesc: 'Reveals the nearest rival within 650px with a crimson scent trail for 4.0s, granting +24% pursuit speed toward them and siphoning HP on close pressure.',
    counterplay: 'Scent bonus only works while closing distance — break line-of-sight around monoliths.',
    passiveName: 'Crimson Feast',
    passiveDesc: 'Eliminations restore +45 HP and grant +25% bonus orb nutrition for 4s.',
    params: {
      cooldown: 14,
      duration: 4.0,
      range: 650,
      radius: 120,
      strength: 1.24, // pursuit speed mult
      secondaryStrength: 24, // close aura siphon dmg/s
    },
  },
  chrono: {
    archetype: 'chrono',
    snakeName: 'Temporal Chrono',
    role: 'Tactical Encircler',
    iconKey: 'chrono_warp',
    badge: 'Control',
    themeColor: '#d97706',
    glowColor: '#fde68a',
    activeName: 'Time Warp',
    activeShortDesc: 'Golden temporal dome that slows rivals inside by 50%',
    activeDesc: 'Expands a 230px clockwork dome for 3.6s that dilates time around the head, cutting rival speed & turn rate inside by 50%.',
    counterplay: 'Dome moves with Chrono’s head — dash or blink outside the golden perimeter.',
    passiveName: 'Chronometer',
    passiveDesc: 'Reduces incoming slow and disruption durations by 40%.',
    params: {
      cooldown: 15,
      duration: 3.6,
      range: 230,
      radius: 230,
      strength: 0.5, // rival speed multiplier inside dome
    },
  },
  ninja: {
    archetype: 'ninja',
    snakeName: 'Shadow Ninja',
    role: 'Deception & Flank',
    iconKey: 'ninja_clone',
    badge: 'Decoy',
    themeColor: '#94a3b8',
    glowColor: '#cbd5e1',
    activeName: 'Shadow Clone',
    activeShortDesc: 'Splits a decoy serpent ahead while briefly cloaking',
    activeDesc: 'Vanishes in a 0.9s smoke step while launching an autonomous Shadow Clone for 4.2s along a split trajectory to bait rival turns.',
    counterplay: 'The clone leaves faint smoke ripples and dissipates cleanly on impact.',
    passiveName: 'Shinobi Step',
    passiveDesc: 'Slightly faster base acceleration when entering or exiting a boost.',
    params: {
      cooldown: 13,
      duration: 4.2,
      range: 340,
      radius: 65,
      strength: 0.9, // cloak duration seconds
      secondaryStrength: 4.2, // clone lifetime
    },
  },
  crystal: {
    archetype: 'crystal',
    snakeName: 'Prismatic Crystal',
    role: 'Armored Bastion',
    iconKey: 'crystal_shield',
    badge: 'Defense',
    themeColor: '#22d3ee',
    glowColor: '#a5f3fc',
    activeName: 'Crystal Shield',
    activeShortDesc: 'Faceted barrier that deflects 1 lethal body collision',
    activeDesc: 'Encases the head in prismatic crystal for 3.2s, absorbing 1 lethal body crash (bouncing safely clear) and reflecting knockback.',
    counterplay: 'Shatters immediately on the first impact; force the deflection then re-engage.',
    passiveName: 'Faceted Carapace',
    passiveDesc: '+35% max HP and 25% reduced hazard/ability damage (-6% base speed).',
    params: {
      cooldown: 15,
      duration: 3.2,
      range: 0,
      radius: 44,
      strength: 1, // crash deflections
      secondaryStrength: 85, // safe bounce impulse
    },
  },
  alien: {
    archetype: 'alien',
    snakeName: 'Xenomorph Alien',
    role: 'Gravity Manipulator',
    iconKey: 'alien_gravity',
    badge: 'Pull',
    themeColor: '#10b981',
    glowColor: '#6ee7b7',
    activeName: 'Gravity Well',
    activeShortDesc: 'Deploys a cosmic vortex pulling orbs & rivals inward',
    activeDesc: 'Anchors a 240px Gravity Well 160px ahead for 4.0s that spirals food orbs and rival snakes toward its center, setting up surgical cutoffs.',
    counterplay: 'Boost tangentially around the outer rim to slingshot free of the pull.',
    passiveName: 'Bio-Luminescence',
    passiveDesc: 'Gains +10% bonus growth mass from energy orbs pulled inside Gravity Well.',
    params: {
      cooldown: 14,
      duration: 4.0,
      range: 160,
      radius: 240,
      strength: 3.2, // inward pull force
    },
  },
};

export function getSnakeAbilityConfig(archetype?: SnakeArchetype): SnakeAbilityConfig {
  if (!archetype) return SNAKE_ABILITY_CONFIGS.cyber;
  return SNAKE_ABILITY_CONFIGS[archetype] || SNAKE_ABILITY_CONFIGS.cyber;
}
