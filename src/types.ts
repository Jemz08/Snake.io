export type SnakeArchetype =
  | 'angel'
  | 'devil'
  | 'blackhole'
  | 'robot'
  | 'dragon'
  | 'cyber'
  | 'phoenix'
  | 'frost'
  | 'venom'
  | 'storm'
  | 'phantom'
  | 'vampire'
  | 'chrono'
  | 'ninja'
  | 'crystal'
  | 'alien';

export type ArenaThemeId =
  | 'mystic_forest'
  | 'cosmic_void'
  | 'frozen_realm'
  | 'volcanic_arena'
  | 'ancient_ruins'
  | 'cybernetic_arena';

export type KillCause = 'cutoff' | 'ability' | 'hazard' | 'boss';

export type SkillIconKey =
  | 'angel_dash'
  | 'devil_rage'
  | 'void_blink'
  | 'robot_overdrive'
  | 'dragon_breath'
  | 'cyber_pulse'
  | 'phoenix_rebirth'
  | 'frost_field'
  | 'venom_trail'
  | 'storm_strike'
  | 'phantom_phase'
  | 'vampire_hunt'
  | 'chrono_warp'
  | 'ninja_clone'
  | 'crystal_shield'
  | 'alien_gravity';

export interface SnakeSegment {
  x: number;
  y: number;
  angle: number;
}

export interface Snake {
  id: string;
  name: string;
  isPlayer: boolean;
  skinId: string;
  x: number;
  y: number;
  angle: number;
  targetAngle: number;
  turnRate?: number; // Live angular velocity for natural banking & turn animation
  speed: number;
  baseSpeed: number;
  boostSpeed: number;
  length: number;
  targetLength: number;
  growthLevel?: number;
  score: number;
  kills: number;
  hp: number;
  maxHp: number;
  isDead: boolean;
  segments: SnakeSegment[];
  isBoosting: boolean;
  color: string;
  accentColor: string;
  deathEffectId?: DeathEffectType;
  archetype?: SnakeArchetype;
  // AABB Bounding Box for ultra-fast collision rejection
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
  // Shield Defense System (Arena Energy Orbs)
  shieldHp?: number;
  maxShieldHp?: number;
  shieldTimer?: number;
  // Bot AI fields
  botTargetX?: number;
  botTargetY?: number;
  botTurnTimer?: number;
  botBoostTimer?: number;
  botIntent?: 'forage' | 'hunt' | 'evade' | 'cutoff';
  invincibleTimer?: number;
  // Animation & Feedback Timers (in seconds)
  spawnAnimTimer?: number;
  hitFlashTimer?: number;
  levelUpPulseTimer?: number;
  abilityStartFlash?: number;
  abilityEndFlash?: number;
  nearMissCooldown?: number;
  killStreak?: number;
  killStreakTimer?: number;
  // Archetype Active & Passive Ability State
  abilityCooldownTimer?: number; // Countdown in seconds until signature skill ready (0 = ready)
  abilityActiveTimer?: number; // Active duration timer in seconds
  abilityLevel?: number;
  // Signature Skill State Fields
  soulHarvestBonus?: number; // Devil kill momentum bonus
  lastDamageTakenTime?: number; // Angel Grace out-of-combat regen
  autoRepairTimer?: number; // Robot passive nanite repair timer
  isOverheated?: boolean; // Robot Overdrive post-boost cooling state
  overheatTimer?: number;
  empDisruptTimer?: number; // Cyber Pulse Wave turn/boost disruption on victims
  stunTimer?: number; // Storm Thunder Strike shock slow on victims
  chronoSlowTimer?: number; // Chrono Time Warp dilation slow on victims
  burnTimer?: number; // Dragon Breath / Infernal Rage scorch DoT
  burnAttackerId?: string;
  hasRevived?: boolean; // Phoenix Rebirth (once per match)
  trailDropTimer?: number; // Venom Toxic Trail / Phoenix ember emission
  freezeLevel?: number; // Frost Field chill stacks (0..5)
  freezeTimer?: number;
  poisonTimer?: number; // Venom DoT timer
  poisonDamagePerSec?: number;
  poisonAttackerId?: string;
  isPhasing?: boolean; // Phantom Phase Shift intangibility
  chronoBubbleActive?: boolean; // Chrono Time Warp active dome
  cloakTimer?: number; // Ninja Shadow Clone brief invisibility step
  crystalShieldCharges?: number; // Crystal Shield absorbs 1 lethal crash
  bloodHuntTargetId?: string | null; // Vampire Blood Hunt locked prey
  dashAngle?: number; // Angel Celestial Dash heading
  blinkTelegraphTimer?: number; // Void Blink brief arrival telegraph
  blinkOriginX?: number;
  blinkOriginY?: number;
  blinkTargetX?: number;
  blinkTargetY?: number;
  // Customization & Visual Flair
  trailId?: TrailType;
  activeEmote?: ActiveEmote | null;
  // Boss Raid & Elite attributes
  isBoss?: boolean;
  bossPhase?: 1 | 2 | 3;
  bossAttackTelegraph?: string | null;
  bossAttackTimer?: number;
  bossShockwaveCharging?: boolean;
  bossVortexActive?: boolean;
  bossChargeTimer?: number;
  bossCores?: Array<{ id: number; hp: number; maxHp: number; segIndex: number; isDestroyed?: boolean }>;
  // Bounty Hunter attributes
  isBountyTarget?: boolean;
  bountyStars?: number; // 1 to 5
  bountyValue?: number; // Cash bounty
  bountySurvivalTimer?: number;
}

export interface AbilityZone {
  id: number;
  ownerId: string;
  type:
    | 'frost_field'
    | 'gravity_well'
    | 'thunder_strike'
    | 'pulse_wave'
    | 'boss_shockwave'
    | 'void_rift';
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  duration: number;
  maxDuration: number;
  delayTimer?: number; // Telegraph countdown before activation (Thunder Strike / Boss Shockwave)
  maxDelay?: number;
  triggered?: boolean;
  color: string;
  accentColor: string;
  strength?: number;
}

export interface ShadowClone {
  id: number;
  ownerId: string;
  name: string;
  skinId: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  segments: SnakeSegment[];
  color: string;
  accentColor: string;
  duration: number;
  maxDuration: number;
}

export interface CollectingOrb {
  id: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  targetSnakeId: string;
  color: string;
  radius: number;
  isCashCoin?: boolean;
  elapsed: number;
  duration: number;
}

export interface CombatFeedbackBanner {
  id: number;
  kind: 'dodge' | 'streak' | 'levelup' | 'skill' | 'rebirth';
  title: string;
  detail?: string;
  color: string;
  time: number;
}

export interface ActiveEmote {
  id: EmoteType;
  text: string;
  icon: string;
  color: string;
  timer: number;
  maxTimer: number;
}

export interface TrailHazard {
  id: number;
  ownerId: string;
  x: number;
  y: number;
  radius: number;
  type: 'fire' | 'ice' | 'toxic';
  duration: number;
  maxDuration: number;
  color: string;
}

export interface FoodItem {
  id: number;
  x: number;
  y: number;
  radius: number;
  value: number;
  exp: number;
  color: string;
  pulsePhase: number;
  isSpecial?: boolean;
  isCashCoin?: boolean;
  cashValue?: number;
  duration?: number;
  maxDuration?: number;
}

export interface ShieldPowerup {
  id: number;
  x: number;
  y: number;
  radius: number;
  pulsePhase: number;
  bobOffset: number;
  shieldAmount: number;
}

export type ObstacleShape = 'circle' | 'rect';

export interface MapObstacle {
  id: number;
  x: number;
  y: number;
  shape: ObstacleShape;
  radius?: number;
  width?: number;
  height?: number;
  rotation?: number;
  label?: string;
  type: 'monolith' | 'runic_pillar' | 'stone_barrier';
  color: string;
  borderColor: string;
  glowColor: string;
  hitPulse?: number;
}

export interface ExplosionEffect {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  duration: number;
  elapsed: number;
  style?:
    | 'standard'
    | 'supernova'
    | 'void'
    | 'plasma'
    | 'skull'
    | 'cash'
    | 'bat-swarm'
    | 'retro-pixel-puff'
    | 'retro-crt-glitch'
    | 'retro-comic-pow'
    | 'retro-arcade-ghost'
    | 'retro-coin-shower'
    | 'retro-pixel-skull'
    | 'retro-synth-vector'
    | 'retro-voxel-shatter'
    | 'retro-slime-splat'
    | 'retro-black-hole';
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  shape?:
    | 'square'
    | 'circle'
    | 'spark'
    | 'skull'
    | 'dollar'
    | 'binary'
    | 'star'
    | 'lightning'
    | 'bat'
    | 'snowflake'
    | 'gear'
    | 'fire-trail'
    | 'acid'
    | 'feather'
    | 'retro-coin'
    | 'retro-ghost'
    | 'retro-voxel'
    | 'retro-slime'
    | 'retro-vector'
    | 'retro-comic'
    | 'retro-glitch-bar'
    | 'retro-skull'
    | 'retro-flame-pixel'
    | 'bubble';
  alpha?: number;
  text?: string;
  rotation?: number;
  vRot?: number;
  secondaryColor?: string;
}

export interface DamagePopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

export interface KillNotification {
  id: number;
  killer: string;
  victim: string;
  cause: KillCause;
  abilityName?: string;
  time: number;
  rewardCoins?: number;
}

export type SkinRarity = 'common' | 'uncommon' | 'epic' | 'legendary' | 'mythic' | 'secret';

export interface SkinDef {
  id: string;
  name: string;
  archetype?: SnakeArchetype;
  rarity?: SkinRarity;
  badge?: string;
  price: number;
  crateExclusive?: boolean;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  coreGlow: string;
  eyeColor: string;
  pattern:
    | 'cyber'
    | 'stealth'
    | 'gold'
    | 'neon'
    | 'matrix'
    | 'plasma'
    | 'glacial'
    | 'celestial'
    | 'infernal'
    | 'cosmic_void'
    | 'mecha'
    | 'draconic'
    | 'phoenix'
    | 'frost'
    | 'venom'
    | 'storm'
    | 'phantom'
    | 'vampire'
    | 'chrono'
    | 'ninja'
    | 'crystal'
    | 'alien'
    | 'rainbow'
    | 'glitch';
  headDetail:
    | 'dual-cannon'
    | 'visor'
    | 'optic-sensor'
    | 'spikes'
    | 'angel-wings-halo'
    | 'devil-horns'
    | 'singularity-vortex'
    | 'mecha-visor-antennas'
    | 'dragon-crest'
    | 'phoenix-crest'
    | 'frost-horns'
    | 'venom-fangs'
    | 'storm-conductor'
    | 'phantom-cowl'
    | 'vampire-fangs'
    | 'chrono-gear'
    | 'ninja-mask'
    | 'crystal-facets'
    | 'alien-antennae';
  specialAura?: string;
  description: string;
}

export type DeathEffectType =
  | 'retro-pixel-kaboom'
  | 'retro-crt-glitch'
  | 'retro-comic-boom'
  | 'retro-arcade-ghost'
  | 'retro-coin-jackpot'
  | 'retro-pixel-skull'
  | 'retro-synth-vector'
  | 'retro-voxel-shatter'
  | 'retro-slime-splat'
  | 'retro-black-hole'
  | 'cyber-matrix'
  | 'nuclear-supernova'
  | 'neon-skull'
  | 'void-singularity'
  | 'golden-cash-storm'
  | 'plasma-storm'
  | 'laser-fireworks'
  | 'bat-swarm';

export interface DeathEffectDef {
  id: DeathEffectType;
  name: string;
  price: number;
  description: string;
  badge: string;
  primaryColor: string;
  secondaryColor: string;
  icon: string;
  particleCount: number;
  style?: string;
}

export type TrailType =
  | 'none'
  | 'matrix'
  | 'lightning'
  | 'rainbow'
  | 'fire'
  | 'bubbles'
  | 'stardust';

export interface TrailDef {
  id: TrailType;
  name: string;
  price: number;
  description: string;
  badge: string;
  color: string;
  glowColor: string;
  primaryColor?: string;
  previewGradient?: string;
  rarity?: string;
  icon: string;
}

export type EmoteType =
  | 'target'
  | 'gg'
  | 'overload'
  | 'fire'
  | 'shield'
  | 'dust';

export interface EmoteDef {
  id: EmoteType;
  label?: string;
  name?: string;
  badgeText: string;
  icon: string;
  color: string;
}

export type GameMode =
  | 'battle_royale'
  | 'boss_raid'
  | 'bounty_hunt'
  | 'horde'
  | 'instant_death'
  | 'pellet_rush';

export interface BossRaidInfo {
  bossId: string;
  name: string;
  phase: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  telegraph: string | null;
  coresRemaining: number;
  totalCores: number;
  isEnraged: boolean;
  vortexActive?: boolean;
}

export interface BountyInfo {
  targetId: string;
  targetName: string;
  isPlayer: boolean;
  bountyValue: number;
  stars: number;
  distance: number;
  angleToTarget: number;
  survivalTimer?: number;
}

export type BotDifficulty = 'casual' | 'tactical' | 'nightmare';

export interface GameModeDef {
  id: GameMode;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  badge?: string;
  badgeColor?: string;
  multiplierText?: string;
}

export interface MasteryBadge {
  id: string;
  name: string;
  icon: string;
  description: string;
  unlocked: boolean;
  progress: number;
  maxProgress: number;
  category: string;
}

export interface BattlePassTier {
  tier: number;
  requiredXp: number;
  rewardType: 'coins' | 'trail' | 'skin' | 'emote';
  rewardValue: string | number;
  rewardName: string;
  rewardIcon: string;
  claimed?: boolean;
}

export interface PlayerProfile {
  name: string;
  coins: number;
  highScore: number;
  maxKills: number;
  selectedSkinId: string;
  unlockedSkinIds: string[];
  selectedDeathEffectId: DeathEffectType;
  unlockedDeathEffectIds: DeathEffectType[];
  selectedAvatarId?: string;
  unlockedAvatarIds?: string[];
  selectedTrailId?: TrailType;
  unlockedTrailIds?: TrailType[];
  unlockedTrails?: TrailType[];
  selectedEmoteId?: EmoteType;
  unlockedEmoteIds?: EmoteType[];
  selectedGameMode?: GameMode;
  selectedArenaTheme?: ArenaThemeId;
  botDifficulty?: BotDifficulty;
  botCount?: number;
  modeHighScores?: Partial<Record<GameMode, number>>;
  battlePassXp?: number;
  claimedBattlePassTiers?: number[];
  claimedPassTiers?: number[];
  selectedMasteryBadge?: string;
  unlockedMasteryBadges?: string[];
  totalAbilitiesUsed?: number;
  totalNearMisses?: number;
  totalHordeWavesBeaten?: number;
  totalCoinsEarned?: number;
  totalGamesPlayed?: number;
  totalKills?: number;
  highestWave?: number;
  totalBossesDefeated?: number;
  totalBountiesClaimed?: number;
  totalBountySurvivals?: number;
}

export type MissionType =
  | 'play_games'
  | 'kills'
  | 'earn_cash'
  | 'use_abilities'
  | 'reach_length'
  | 'reach_score';

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  type: MissionType;
  target: number;
  current: number;
  rewardCash: number;
  isClaimed: boolean;
  iconName: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  score: number;
  kills: number;
  skinId: string;
  badge?: string;
  date?: string;
  isPlayer?: boolean;
}

export interface HudElementPosition {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  visible?: boolean;
}

export interface HudLayoutConfig {
  isFloatingJoystick: boolean;
  joystick: HudElementPosition;
  boostBtn: HudElementPosition;
  abilityBtn: HudElementPosition;
  statsBar: HudElementPosition;
  minimap: HudElementPosition;
  leaderboard: HudElementPosition;
}
