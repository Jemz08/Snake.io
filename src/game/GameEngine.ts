import {
  AbilityZone,
  ArenaThemeId,
  BossRaidInfo,
  BotDifficulty,
  BountyInfo,
  CollectingOrb,
  CombatFeedbackBanner,
  DamagePopup,
  DeathEffectType,
  EmoteType,
  ExplosionEffect,
  FoodItem,
  GameMode,
  KillCause,
  KillNotification,
  MapObstacle,
  Particle,
  ShadowClone,
  ShieldPowerup,
  Snake,
  TrailHazard,
  TrailType,
} from '../types';
import {
  playAbilitySound,
  playBossAlarmSound,
  playBossDefeatedSound,
  playBossVortexSound,
  playBountyClaimedSound,
  playBountySurvivalSound,
  playBountyTargetAlertSound,
  playCashSound,
  playEatSound,
  playKillSound,
  playLevelUpSound,
  playNearMissSound,
  playShieldDeflectSound,
  playShieldPickupSound,
  playStreakSound,
} from '../utils/audio';
import { SKINS, getSkinById } from '../utils/skins';
import { DEATH_EFFECTS } from '../utils/deathEffects';
import { updateMissionProgress } from '../utils/missions';
import { recordPlayerScore } from '../utils/leaderboard';
import { getEmoteById } from '../utils/emotes';
import { SpatialHashGrid } from './SpatialHashGrid';
import { AbilityEngineContext, AbilitySystem } from './abilities/AbilitySystem';
import { getSnakeAbilityConfig } from './abilities/abilityConfig';
import { ArenaWorldData, generateArenaEnvironment } from './arena/ArenaEnvironment';
import { getArenaTheme } from './arena/arenaThemes';
import { emitDeathEffect } from './deathEffectEmitter';
import { getGameSettings, VfxQuality } from '../utils/settings';
import { PixelVfxManager } from './vfx/PixelVfxManager';

const WORLD_SIZE = 5600;
const MAX_FOOD = 320;
const MAX_SHIELDS = 12;
const BOT_COUNT = 24;

const BOT_NAMES = [
  'AeroViper',
  'Mecha-X',
  'Apex-9',
  'GlitchFang',
  'IronHydra',
  'VoltSurge',
  'Phantom',
  'Slayer-01',
  'NeonBite',
  'CyberWorm',
  'TitanMech',
  'ShadowCobra',
  'NullPointer',
  'CryoStalker',
  'RazorBack',
  'QuantumFang',
  'DarkByte',
  'Vortex-7',
  'PulseReaper',
  'OmegaSerpent',
  'ByteVenom',
  'Warhound-X',
  'ZeroCool',
  'Hyperion',
  'VectorStriker',
  'SolarRaptor',
  'ExoGoliath',
  'Spectre-X',
];

export class GameEngine {
  public worldSize = WORLD_SIZE;
  public arenaTheme: ArenaThemeId = 'mystic_forest';
  public arenaWorld: ArenaWorldData;

  public snakes: Snake[] = [];
  public foods: FoodItem[] = [];
  public shields: ShieldPowerup[] = [];
  public obstacles: MapObstacle[] = [];

  // High-performance Spatial Hash Grids for O(1) broadphase queries
  public frameCount = 0;
  public elapsedTime = 0;
  public segmentGrid = new SpatialHashGrid<{ id: string; snakeId: string; x: number; y: number; segIndex: number }>(220);
  public foodGrid = new SpatialHashGrid<{ id: number; food: FoodItem; x: number; y: number }>(220);

  // Skill-based world effects & animations
  public abilityZones: AbilityZone[] = [];
  public shadowClones: ShadowClone[] = [];
  public trailHazards: TrailHazard[] = [];
  public collectingOrbs: CollectingOrb[] = [];
  public explosions: ExplosionEffect[] = [];
  public particles: Particle[] = [];
  public damagePopups: DamagePopup[] = [];
  public killFeed: KillNotification[] = [];
  public feedbackBanners: CombatFeedbackBanner[] = [];
  public pixelVfx = new PixelVfxManager();
  public cameraShake = 0;

  // Game Mode & Progression State
  public gameMode: GameMode = 'battle_royale';
  public botDifficulty: BotDifficulty = 'tactical';
  public botCountSetting = 24;
  public currentWave = 1;
  public waveEnemiesRemaining = 0;
  public waveAnnouncement: string | null = null;
  public waveAnnouncementTimer = 0;
  public pelletRushTimer = 90;
  public onWaveCleared?: (wave: number) => void;
  public onEmoteTriggered?: (snakeId: string, emote: EmoteType) => void;

  // Boss Raid State (pure dodgeable positional mechanics — zero weapons!)
  public bossSnake: Snake | null = null;
  public bossAttackTimer = 0;
  public bossVortexActive = false;
  public onBossDefeated?: (bossName: string, rewardCash: number) => void;

  // Bounty Hunt State ("Most Wanted")
  public mostWantedSnake: Snake | null = null;
  public bountySurvivalCountdown = 20;
  public bountyScanTimer = 0;
  public onBountyClaimed?: (targetName: string, cash: number) => void;
  public onBountySurvival?: (rewardCash: number) => void;

  // Callbacks to App Shell
  public playerSnake: Snake | null = null;
  public onPlayerDeath?: (stats: {
    score: number;
    kills: number;
    coins: number;
    length: number;
    abilitiesUsed: number;
    nearMisses: number;
  }) => void;
  public onKill?: (victim: string, cause: KillCause, cashEarned: number) => void;
  public onCashEarned?: (amount: number, reason: string) => void;

  private nextEntityId = 1;
  private isRunning = false;
  private sessionAbilitiesUsed = 0;
  private sessionNearMisses = 0;

  constructor() {
    this.arenaWorld = generateArenaEnvironment(WORLD_SIZE, this.arenaTheme, []);
    this.initWorld();
  }

  private getVfxQuality(): VfxQuality {
    return getGameSettings().vfxQuality || 'high';
  }

  private getAbilityContext(): AbilityEngineContext {
    return {
      worldSize: this.worldSize,
      snakes: this.snakes,
      foods: this.foods,
      trailHazards: this.trailHazards,
      abilityZones: this.abilityZones,
      shadowClones: this.shadowClones,
      explosions: this.explosions,
      particles: this.particles,
      damagePopups: this.damagePopups,
      nextId: () => this.nextEntityId++,
      applyDamage: (target, damage, attackerId, abilityName, hitAngle) =>
        this.applyDamageToSnake(target, damage, attackerId, 'ability', abilityName, hitAngle),
      pushFeedback: (banner) => this.pushFeedbackBanner(banner),
      triggerCameraShake: (intensity) => {
        this.cameraShake = Math.min(14, Math.max(this.cameraShake, intensity));
      },
      onAbilityActivated: (snake, worldX, worldY) => {
        if (snake.isPlayer) {
          this.sessionAbilitiesUsed++;
          updateMissionProgress('use_abilities', 1);
        }
        this.pixelVfx.spawnSkillActivate(snake, this.getVfxQuality(), worldX, worldY);
      },
      onAbilityExpired: (snake) => {
        this.pixelVfx.spawnSkillExpire(snake, this.getVfxQuality());
      },
      onSpecialVfx: (kind, snake) => {
        this.pixelVfx.spawnSpecialEvent(kind, snake, this.getVfxQuality());
      },
      onWorldSkillImpact: (archetype, x, y, ownerId) => {
        const owner = this.snakes.find((s) => s.id === ownerId);
        if (owner) {
          this.pixelVfx.spawnSkillActivate(owner, this.getVfxQuality(), x, y);
        } else {
          this.pixelVfx.spawnSkillActivate(
            {
              id: ownerId,
              archetype,
              isPlayer: false,
              angle: 0,
              segments: [{ x, y, angle: 0 }],
            } as Snake,
            this.getVfxQuality(),
            x,
            y
          );
        }
      },
    };
  }

  public pushFeedbackBanner(banner: Omit<CombatFeedbackBanner, 'id' | 'time'>): void {
    this.feedbackBanners.unshift({
      ...banner,
      id: this.nextEntityId++,
      time: Date.now(),
    });
    if (this.feedbackBanners.length > 3) {
      this.feedbackBanners.pop();
    }
  }

  public initWorld() {
    this.foods = [];
    this.shields = [];
    this.abilityZones = [];
    this.shadowClones = [];
    this.trailHazards = [];
    this.collectingOrbs = [];
    this.explosions = [];
    this.particles = [];
    this.damagePopups = [];
    this.killFeed = [];
    this.feedbackBanners = [];
    this.pixelVfx.reset();
    this.cameraShake = 0;

    this.initObstacles();
    this.arenaWorld = generateArenaEnvironment(WORLD_SIZE, this.arenaTheme, this.obstacles);

    for (let i = 0; i < MAX_FOOD; i++) {
      this.spawnFood();
    }
    for (let i = 0; i < MAX_SHIELDS; i++) {
      this.spawnShield();
    }
  }

  /**
   * Sculpted Arena Monoliths, Runic Pillars, and Carved Stone Barriers
   * positioned for interesting skill-based weaving, cutoffs, and Phase Shift plays.
   */
  public initObstacles() {
    this.obstacles = [];
    const C = WORLD_SIZE / 2;
    const theme = getArenaTheme(this.arenaTheme);

    const addCircle = (x: number, y: number, radius: number, type: 'monolith' | 'runic_pillar') => {
      this.obstacles.push({
        id: this.nextEntityId++,
        x,
        y,
        shape: 'circle',
        radius,
        type,
        color: theme.obstacleBody,
        borderColor: theme.obstacleRune,
        glowColor: theme.crystalEdge,
        hitPulse: 0,
      });
    };

    const addRect = (x: number, y: number, width: number, height: number) => {
      this.obstacles.push({
        id: this.nextEntityId++,
        x,
        y,
        shape: 'rect',
        width,
        height,
        type: 'stone_barrier',
        color: theme.obstacleBody,
        borderColor: theme.obstacleRune,
        glowColor: theme.crystalEdge,
        hitPulse: 0,
      });
    };

    // 1. Central Sanctum Monolith + 4 symmetrical carved stone gates
    addCircle(C, C, 78, 'monolith');
    addRect(C - 260, C, 38, 165);
    addRect(C + 260, C, 38, 165);
    addRect(C, C - 260, 165, 38);
    addRect(C, C + 260, 165, 38);

    // 2. Four Quadrant Shrine Rings (runic pillars + flanking cover walls)
    const qOff = WORLD_SIZE * 0.26;
    const quadrants = [
      { x: C - qOff, y: C - qOff },
      { x: C + qOff, y: C - qOff },
      { x: C - qOff, y: C + qOff },
      { x: C + qOff, y: C + qOff },
    ];
    for (const q of quadrants) {
      addCircle(q.x, q.y, 56, 'runic_pillar');
      addRect(q.x - 190, q.y, 34, 130);
      addRect(q.x + 190, q.y, 34, 130);
    }

    // 3. Mid-ring tactical stone pillars (evenly spaced for smooth slalom paths)
    const ringRadius = WORLD_SIZE * 0.36;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      addCircle(C + Math.cos(a) * ringRadius, C + Math.sin(a) * ringRadius, 46, 'runic_pillar');
    }
  }

  public start(
    playerName: string,
    playerSkinId: string,
    playerDeathEffectId: DeathEffectType = 'retro-pixel-kaboom',
    playerTrailId: TrailType = 'none',
    gameMode: GameMode = 'battle_royale',
    botDifficulty: BotDifficulty = 'tactical',
    botCount = 24,
    arenaTheme: ArenaThemeId = 'mystic_forest'
  ) {
    this.arenaTheme = arenaTheme;
    this.gameMode = gameMode;
    this.botDifficulty = botDifficulty;
    this.botCountSetting = botCount;
    this.currentWave = 1;
    this.pelletRushTimer = 90;
    this.waveAnnouncement = null;
    this.waveAnnouncementTimer = 0;
    this.elapsedTime = 0;
    this.sessionAbilitiesUsed = 0;
    this.sessionNearMisses = 0;

    this.initWorld();
    this.snakes = [];

    // Spawn player in a clear pocket just outside the central sanctum ring
    const spawnAngle = Math.random() * Math.PI * 2;
    const spawnDist = 380;
    const startX = WORLD_SIZE / 2 + Math.cos(spawnAngle) * spawnDist;
    const startY = WORLD_SIZE / 2 + Math.sin(spawnAngle) * spawnDist;

    this.playerSnake = this.createSnake(
      'player',
      playerName || 'Viper',
      true,
      playerSkinId,
      startX,
      startY,
      spawnAngle + Math.PI / 2,
      playerDeathEffectId,
      playerTrailId
    );
    this.snakes.push(this.playerSnake);
    this.pixelVfx.setFocusPoint(this.playerSnake.x, this.playerSnake.y);
    this.pixelVfx.prewarmForArchetype(this.playerSnake.archetype);
    this.pixelVfx.spawnArchetypeRespawn(this.playerSnake, this.getVfxQuality());

    this.bossSnake = null;
    this.mostWantedSnake = null;
    this.bossVortexActive = false;
    this.bountySurvivalCountdown = 20;

    if (this.gameMode === 'horde') {
      this.initHordeWave(1);
    } else if (this.gameMode === 'boss_raid') {
      this.initBossRaid();
    } else if (this.gameMode === 'bounty_hunt') {
      this.initBountyHunt();
    } else {
      const count = Math.max(8, Math.min(40, botCount));
      for (let i = 0; i < count; i++) {
        this.spawnBot(i);
      }
    }

    if (this.gameMode === 'pellet_rush') {
      for (let i = 0; i < 120; i++) {
        this.spawnFood(undefined, undefined, true, undefined, 3);
      }
    }

    this.isRunning = true;
    updateMissionProgress('play_games', 1);
  }

  public initHordeWave(wave: number) {
    this.currentWave = wave;
    const isBossWave = wave % 5 === 0;
    this.waveAnnouncement = isBossWave
      ? `Dreadnought Titan incoming · Wave ${wave}`
      : `Wave ${wave} incoming`;
    this.waveAnnouncementTimer = 3.0;

    if (this.playerSnake) {
      this.spawnShield(this.playerSnake.x - 110, this.playerSnake.y + 110);
    }

    const droneCount = 4 + wave * 2;
    this.waveEnemiesRemaining = droneCount;
    for (let i = 0; i < droneCount; i++) {
      this.spawnHordeDrone(i, wave);
    }
  }

  private spawnHordeDrone(index: number, wave: number) {
    const isBoss = wave % 5 === 0 && index === 0;
    const name = isBoss ? 'Dreadnought Titan' : `Swarm-${index + 1}`;
    const skinId = isBoss ? 'robot-titan' : wave >= 3 ? 'devil-infernal' : 'alien-xenomorph';
    const margin = 480;
    const px = this.playerSnake?.x || WORLD_SIZE / 2;
    const py = this.playerSnake?.y || WORLD_SIZE / 2;
    const spawnAngle = (index / (4 + wave * 2)) * Math.PI * 2;
    const spawnDist = 760 + Math.random() * 380;
    const x = Math.max(margin, Math.min(WORLD_SIZE - margin, px + Math.cos(spawnAngle) * spawnDist));
    const y = Math.max(margin, Math.min(WORLD_SIZE - margin, py + Math.sin(spawnAngle) * spawnDist));

    const drone = this.createSnake(
      `horde_${this.nextEntityId++}`,
      name,
      false,
      skinId,
      x,
      y,
      spawnAngle + Math.PI,
      'retro-pixel-kaboom',
      isBoss ? 'fire' : wave > 2 ? 'lightning' : 'none'
    );

    if (isBoss) {
      drone.maxHp = 320;
      drone.hp = 320;
      drone.length = 42;
      drone.targetLength = 42;
    } else {
      drone.maxHp = 75 + wave * 10;
      drone.hp = drone.maxHp;
      drone.length = 12 + wave * 2;
      drone.targetLength = drone.length;
    }
    this.snakes.push(drone);
    this.pixelVfx.spawnArchetypeRespawn(drone, this.getVfxQuality());
  }

  public initBossRaid() {
    this.waveAnnouncement = 'Apex Leviathan awakened';
    this.waveAnnouncementTimer = 3.6;
    playBossAlarmSound();

    const C = WORLD_SIZE / 2;
    const boss = this.createSnake(
      'mecha_hydra_boss',
      'Apex Leviathan',
      false,
      'robot-titan',
      C + 360,
      C,
      Math.PI,
      'retro-pixel-kaboom',
      'lightning'
    );

    boss.isBoss = true;
    boss.bossPhase = 1;
    boss.maxHp = 2400;
    boss.hp = 2400;
    boss.shieldHp = 600;
    boss.maxShieldHp = 600;
    boss.shieldTimer = 9999;
    boss.length = 68;
    boss.targetLength = 68;
    boss.baseSpeed = 3.4;
    boss.speed = 3.4;
    boss.boostSpeed = 5.4;
    boss.bossCores = [
      { id: 1, hp: 300, maxHp: 300, segIndex: 16, isDestroyed: false },
      { id: 2, hp: 300, maxHp: 300, segIndex: 34, isDestroyed: false },
      { id: 3, hp: 300, maxHp: 300, segIndex: 52, isDestroyed: false },
    ];

    this.bossSnake = boss;
    this.snakes.push(boss);

    for (let i = 0; i < 10; i++) {
      this.spawnBot(i);
    }
    if (this.playerSnake) {
      this.spawnShield(this.playerSnake.x - 120, this.playerSnake.y + 120);
    }
  }

  public initBountyHunt() {
    this.waveAnnouncement = 'Bounty contracts active';
    this.waveAnnouncementTimer = 3.0;
    playBountyTargetAlertSound();

    const count = Math.max(14, this.botCountSetting || 20);
    for (let i = 0; i < count; i++) {
      this.spawnBot(i);
    }

    setTimeout(() => {
      if (this.isRunning && this.gameMode === 'bounty_hunt') {
        this.updateBountyHunterSystem(1.0);
      }
    }, 500);
  }

  /**
   * Skill-based Boss AI — pure dodgeable arena mechanics:
   * Seismic Shockwave Ring, Phase-2 Swarm Spawns, Phase-3 Graviton Pull & Apex Charge.
   */
  public updateBossAI(boss: Snake, dt: number) {
    if (boss.isDead) return;
    this.bossAttackTimer += dt;

    if (boss.hp <= boss.maxHp * 0.65 && boss.bossPhase === 1) {
      boss.bossPhase = 2;
      boss.shieldHp = 450;
      boss.maxShieldHp = 450;
      this.waveAnnouncement = 'Leviathan Phase 2 · Seismic Surge';
      this.waveAnnouncementTimer = 3.2;
      playBossAlarmSound();

      const head = boss.segments[0];
      for (let s = 0; s < 2; s++) {
        const mini = this.createSnake(
          `mini_hydra_${s + 1}`,
          s === 0 ? 'Hydra-Alpha' : 'Hydra-Beta',
          false,
          'cyber-viper',
          head.x + (s === 0 ? -150 : 150),
          head.y + (s === 0 ? 150 : -150),
          boss.angle + (s === 0 ? 0.8 : -0.8),
          'retro-synth-vector',
          'lightning'
        );
        mini.maxHp = 180;
        mini.hp = 180;
        mini.length = 22;
        mini.targetLength = 22;
        this.snakes.push(mini);
      }
    } else if (boss.hp <= boss.maxHp * 0.3 && boss.bossPhase === 2) {
      boss.bossPhase = 3;
      boss.baseSpeed = 4.3;
      boss.boostSpeed = 6.2;
      this.waveAnnouncement = 'Leviathan Enraged · Graviton Vortex';
      this.waveAnnouncementTimer = 3.6;
      playBossAlarmSound();
    }

    const head = boss.segments[0];
    const player = this.playerSnake;
    const target = player && !player.isDead ? player : this.snakes.find((s) => !s.isDead && s.id !== boss.id);

    if (target) {
      const targetAngle = Math.atan2(target.y - head.y, target.x - head.x);
      boss.targetAngle = targetAngle;
    }

    // Periodic Seismic Shockwave (Phase 1+ every 6.5s, faster in Phase 2/3)
    const interval = boss.bossPhase === 3 ? 4.8 : boss.bossPhase === 2 ? 5.6 : 6.8;
    if (this.bossAttackTimer >= interval) {
      this.bossAttackTimer = 0;
      boss.bossAttackTelegraph = 'Seismic Shockwave';
      playBossAlarmSound();
      this.abilityZones.push({
        id: this.nextEntityId++,
        ownerId: boss.id,
        type: 'boss_shockwave',
        x: head.x,
        y: head.y,
        radius: 30,
        maxRadius: boss.bossPhase === 3 ? 380 : 310,
        duration: 0.9,
        maxDuration: 0.9,
        color: '#f97316',
        accentColor: '#fed7aa',
        strength: 110,
      });
      setTimeout(() => {
        if (boss) boss.bossAttackTelegraph = null;
      }, 1100);
    }

    // Phase 3 Graviton Vortex Pull
    if (boss.bossPhase === 3) {
      this.bossVortexActive = true;
      boss.bossVortexActive = true;
      if (Math.random() < 0.05) playBossVortexSound();
      const pullRadius = 420;
      const dtScale = dt * 60;
      for (const s of this.snakes) {
        if (s.isDead || s.id === boss.id) continue;
        const sh = s.segments[0];
        const dist = Math.hypot(sh.x - head.x, sh.y - head.y);
        if (dist < pullRadius && dist > 36) {
          const force = (1 - dist / pullRadius) * 2.4 * dtScale;
          const pullAngle = Math.atan2(head.y - sh.y, head.x - sh.x);
          s.x += Math.cos(pullAngle) * force;
          s.y += Math.sin(pullAngle) * force;
        }
      }
    } else {
      this.bossVortexActive = false;
      boss.bossVortexActive = false;
    }
  }

  public updateBountyHunterSystem(dt: number) {
    this.bountyScanTimer += dt;
    if (this.mostWantedSnake && (this.mostWantedSnake.isDead || !this.snakes.includes(this.mostWantedSnake))) {
      this.mostWantedSnake = null;
    }

    if (!this.mostWantedSnake || this.bountyScanTimer >= 2.0) {
      this.bountyScanTimer = 0;
      const living = this.snakes.filter((s) => !s.isDead && !s.isBoss);
      if (living.length > 0) {
        let best = living[0];
        for (const s of living) {
          if (s.score > best.score) best = s;
        }
        if (best.score >= 80 || this.gameMode === 'bounty_hunt') {
          if (this.mostWantedSnake && this.mostWantedSnake.id !== best.id) {
            this.mostWantedSnake.isBountyTarget = false;
          }
          if (!best.isBountyTarget) {
            best.isBountyTarget = true;
            best.bountyStars = Math.min(5, Math.max(1, Math.floor(best.kills / 2) + 1));
            best.bountyValue = 250 + best.bountyStars * 100;
            this.mostWantedSnake = best;
            if (best.isPlayer) {
              this.bountySurvivalCountdown = 20;
              playBountyTargetAlertSound();
            }
          }
        }
      }
    }

    if (this.mostWantedSnake && this.mostWantedSnake.isPlayer && !this.mostWantedSnake.isDead) {
      this.bountySurvivalCountdown -= dt;
      this.mostWantedSnake.bountySurvivalTimer = Math.ceil(Math.max(0, this.bountySurvivalCountdown));
      if (this.bountySurvivalCountdown <= 0) {
        const reward = 350;
        this.bountySurvivalCountdown = 20;
        playBountySurvivalSound();
        this.mostWantedSnake.score += 500;
        this.onCashEarned?.(reward, 'Bounty Survival');
        this.onBountySurvival?.(reward);
        this.pushFeedbackBanner({
          kind: 'streak',
          title: `Bounty survived +$${reward}`,
          color: '#E8A32A',
        });
      }
    }
  }

  public getBossRaidInfo(): BossRaidInfo | null {
    if (!this.bossSnake || this.bossSnake.isDead) return null;
    const cores = this.bossSnake.bossCores || [];
    return {
      bossId: this.bossSnake.id,
      name: this.bossSnake.name,
      phase: this.bossSnake.bossPhase || 1,
      hp: Math.round(this.bossSnake.hp),
      maxHp: this.bossSnake.maxHp,
      shieldHp: Math.round(this.bossSnake.shieldHp || 0),
      maxShieldHp: this.bossSnake.maxShieldHp || 600,
      telegraph: this.bossSnake.bossAttackTelegraph || null,
      coresRemaining: cores.filter((c) => !c.isDestroyed).length,
      totalCores: cores.length,
      isEnraged: (this.bossSnake.bossPhase || 1) >= 3,
      vortexActive: this.bossVortexActive,
    };
  }

  public getBountyInfo(): BountyInfo | null {
    if (!this.mostWantedSnake || this.mostWantedSnake.isDead || !this.playerSnake || this.playerSnake.isDead) {
      return null;
    }
    const target = this.mostWantedSnake;
    const ph = this.playerSnake.segments[0];
    const th = target.segments[0];
    if (!ph || !th) return null;
    return {
      targetId: target.id,
      targetName: target.name,
      isPlayer: target.isPlayer,
      bountyValue: target.bountyValue || 350,
      stars: target.bountyStars || 1,
      distance: Math.round(Math.hypot(th.x - ph.x, th.y - ph.y) / 10),
      angleToTarget: Math.atan2(th.y - ph.y, th.x - ph.x),
      survivalTimer: target.isPlayer ? Math.ceil(this.bountySurvivalCountdown) : undefined,
    };
  }

  public triggerEmote(snakeId: string, emoteId: EmoteType) {
    const snake = this.snakes.find((s) => s.id === snakeId && !s.isDead);
    if (!snake) return;
    const def = getEmoteById(emoteId);
    snake.activeEmote = {
      id: def.id,
      text: def.label || def.badgeText,
      icon: def.icon,
      color: def.color,
      timer: 2.6,
      maxTimer: 2.6,
    };
    if (snake.isPlayer) playAbilitySound(snake.archetype || 'cyber');
    this.onEmoteTriggered?.(snakeId, emoteId);
  }

  public stop() {
    this.isRunning = false;
  }

  private createSnake(
    id: string,
    name: string,
    isPlayer: boolean,
    skinId: string,
    x: number,
    y: number,
    angle: number,
    deathEffectId: DeathEffectType = 'retro-pixel-kaboom',
    trailId: TrailType = 'none'
  ): Snake {
    const skin = getSkinById(skinId);
    const archetype = skin.archetype || 'cyber';
    const initialLength = 12;
    const segments = [];
    for (let i = 0; i < initialLength; i++) {
      segments.push({
        x: x - Math.cos(angle) * (i * 14),
        y: y - Math.sin(angle) * (i * 14),
        angle,
      });
    }

    const baseHp = archetype === 'crystal' ? 135 : 100;
    const baseSpd = isPlayer ? 3.55 : 3.25;

    return {
      id,
      name,
      isPlayer,
      skinId: skin.id,
      x,
      y,
      angle,
      targetAngle: angle,
      turnRate: 0,
      speed: baseSpd,
      baseSpeed: baseSpd,
      boostSpeed: isPlayer ? 6.15 : 5.6,
      length: initialLength,
      targetLength: initialLength,
      growthLevel: 1,
      score: 0,
      kills: 0,
      hp: baseHp,
      maxHp: baseHp,
      isDead: false,
      segments,
      isBoosting: false,
      color: skin.primaryColor,
      accentColor: skin.accentColor,
      deathEffectId,
      trailId,
      archetype,
      botTurnTimer: 0,
      botBoostTimer: 0,
      invincibleTimer: isPlayer ? 95 : 55,
      spawnAnimTimer: 0.4,
      hitFlashTimer: 0,
      levelUpPulseTimer: 0,
      nearMissCooldown: 0,
      killStreak: 0,
      killStreakTimer: 0,
      abilityCooldownTimer: 0,
      abilityActiveTimer: 0,
      abilityLevel: 1,
      hasRevived: false,
      soulHarvestBonus: 0,
      lastDamageTakenTime: 0,
      autoRepairTimer: 4.5,
      isOverheated: false,
      overheatTimer: 0,
    };
  }

  private spawnBot(index: number) {
    const margin = 220;
    let x = margin + Math.random() * (WORLD_SIZE - margin * 2);
    let y = margin + Math.random() * (WORLD_SIZE - margin * 2);
    if (this.playerSnake) {
      const dist = Math.hypot(x - this.playerSnake.x, y - this.playerSnake.y);
      if (dist < 420) {
        x = Math.max(margin, Math.min(WORLD_SIZE - margin, this.playerSnake.x + 560));
      }
    }

    const skin = SKINS[Math.floor(Math.random() * SKINS.length)];
    const name = BOT_NAMES[index % BOT_NAMES.length];
    const angle = Math.random() * Math.PI * 2;
    const randomEffect = DEATH_EFFECTS[Math.floor(Math.random() * DEATH_EFFECTS.length)].id;

    const bot = this.createSnake(
      `bot_${this.nextEntityId++}`,
      name,
      false,
      skin.id,
      x,
      y,
      angle,
      randomEffect
    );
    this.snakes.push(bot);
    this.pixelVfx.spawnArchetypeRespawn(bot, this.getVfxQuality());
  }

  private spawnCashCoin(atX: number, atY: number, cashValue = 10) {
    this.foods.push({
      id: this.nextEntityId++,
      x: Math.max(40, Math.min(WORLD_SIZE - 40, atX)),
      y: Math.max(40, Math.min(WORLD_SIZE - 40, atY)),
      radius: 10,
      value: 2,
      exp: 5,
      color: '#E8A32A',
      pulsePhase: Math.random() * Math.PI * 2,
      isSpecial: true,
      isCashCoin: true,
      cashValue,
      duration: 6.5,
      maxDuration: 6.5,
    });
  }

  private spawnFood(atX?: number, atY?: number, isSpecial = false, duration?: number, valueMult = 1) {
    const margin = 70;
    const x = atX !== undefined ? Math.max(30, Math.min(WORLD_SIZE - 30, atX)) : margin + Math.random() * (WORLD_SIZE - margin * 2);
    const y = atY !== undefined ? Math.max(30, Math.min(WORLD_SIZE - 30, atY)) : margin + Math.random() * (WORLD_SIZE - margin * 2);
    const palette = getArenaTheme(this.arenaTheme).orbPalette;

    this.foods.push({
      id: this.nextEntityId++,
      x,
      y,
      radius: isSpecial ? 8.5 : 5.5 + Math.random() * 2.2,
      value: (isSpecial ? 4 : 1) * valueMult,
      exp: (isSpecial ? 8 : 2) * valueMult,
      color: palette[Math.floor(Math.random() * palette.length)],
      pulsePhase: Math.random() * Math.PI * 2,
      isSpecial,
      duration,
      maxDuration: duration,
    });
  }

  private spawnShield(atX?: number, atY?: number) {
    const margin = 160;
    const x = atX !== undefined ? atX : margin + Math.random() * (WORLD_SIZE - margin * 2);
    const y = atY !== undefined ? atY : margin + Math.random() * (WORLD_SIZE - margin * 2);

    this.shields.push({
      id: this.nextEntityId++,
      x,
      y,
      radius: 18,
      pulsePhase: Math.random() * Math.PI * 2,
      bobOffset: Math.random() * Math.PI * 2,
      shieldAmount: 100,
    });
  }

  // Player Input Methods
  public setPlayerSteering(angle: number) {
    if (this.playerSnake && !this.playerSnake.isDead) {
      this.playerSnake.targetAngle = angle;
    }
  }

  public setPlayerBoosting(boosting: boolean) {
    if (this.playerSnake && !this.playerSnake.isDead) {
      this.playerSnake.isBoosting = boosting;
    }
  }

  public triggerPlayerAbility(): boolean {
    if (this.playerSnake && !this.playerSnake.isDead) {
      return this.triggerActiveAbility(this.playerSnake);
    }
    return false;
  }

  public triggerActiveAbility(snake: Snake): boolean {
    return AbilitySystem.activate(this.getAbilityContext(), snake);
  }

  public rebuildSpatialGrids() {
    this.segmentGrid.clear();
    for (let sIdx = 0; sIdx < this.snakes.length; sIdx++) {
      const snake = this.snakes[sIdx];
      if (snake.isDead) continue;
      const segs = snake.segments;
      const step = segs.length > 60 ? 2 : 1;
      for (let i = 0; i < segs.length; i += step) {
        const seg = segs[i];
        this.segmentGrid.insert({
          id: `${snake.id}_${i}`,
          snakeId: snake.id,
          x: seg.x,
          y: seg.y,
          segIndex: i,
        });
      }
    }

    this.foodGrid.clear();
    for (let i = 0; i < this.foods.length; i++) {
      const food = this.foods[i];
      this.foodGrid.insert({
        id: food.id,
        food,
        x: food.x,
        y: food.y,
      });
    }
  }

  /**
   * Main 60Hz–144Hz Delta-Time Normalized Update Pipeline.
   */
  public update(deltaTime: number) {
    if (!this.isRunning) return;
    const dt = Math.min(Math.max(deltaTime || 1 / 60, 0.001), 0.04);
    const dtScale = dt * 60;
    this.frameCount++;
    this.elapsedTime += dt;

    // Decay subtle camera shake
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 28);
    }

    // Prune expired combat feedback banners (>2.4s)
    if (this.feedbackBanners.length > 0) {
      const now = Date.now();
      this.feedbackBanners = this.feedbackBanners.filter((b) => now - b.time < 2400);
    }

    this.rebuildSpatialGrids();

    if (this.gameMode === 'pellet_rush') {
      this.pelletRushTimer -= dt;
      if (this.pelletRushTimer <= 0) {
        this.pelletRushTimer = 0;
        this.isRunning = false;
        if (this.playerSnake && this.onPlayerDeath) {
          this.onPlayerDeath({
            score: this.playerSnake.score,
            kills: this.playerSnake.kills,
            coins: Math.floor(this.playerSnake.score / 10) + this.playerSnake.kills * 25,
            length: Math.floor(this.playerSnake.length),
            abilitiesUsed: this.sessionAbilitiesUsed,
            nearMisses: this.sessionNearMisses,
          });
        }
        return;
      }
    }

    if (this.waveAnnouncementTimer > 0) {
      this.waveAnnouncementTimer = Math.max(0, this.waveAnnouncementTimer - dt);
      if (this.waveAnnouncementTimer === 0) this.waveAnnouncement = null;
    }

    const abilityCtx = this.getAbilityContext();

    // 1. Update Ability Zones, Shadow Clones, Trail Hazards, Explosions
    AbilitySystem.tickZones(abilityCtx, dt);
    AbilitySystem.tickShadowClones(abilityCtx, dt);
    this.updateTrailHazards(dt);
    this.updateExplosions(dt);

    // 2. Update Snakes (Delta-time movement, smooth turning, abilities, collisions)
    this.updateSnakes(dt, dtScale, abilityCtx);

    // 3. Boss Raid & Bounty Hunt
    if (this.bossSnake && !this.bossSnake.isDead) {
      this.updateBossAI(this.bossSnake, dt);
    }
    this.updateBountyHunterSystem(dt);

    // 4. Collectibles & Magnetic Intake Animations
    this.checkPickups();
    this.updateCollectingOrbs(dt);

    for (let i = this.foods.length - 1; i >= 0; i--) {
      const food = this.foods[i];
      if (food.duration !== undefined) {
        food.duration -= dt;
        if (food.duration <= 0) this.foods.splice(i, 1);
      }
    }

    // 5. Particles, Pixel VFX & Popups
    this.updateEffects(dtScale);
    this.pixelVfx.update(dt, this.snakes, this.getVfxQuality());

    // 6. Respawn depleted arena resources & bots
    if (this.foods.length < MAX_FOOD && Math.random() < 0.65 * dtScale) {
      this.spawnFood();
    }
    if (this.shields.length < MAX_SHIELDS && Math.random() < 0.04 * dtScale) {
      this.spawnShield();
    }

    for (const obs of this.obstacles) {
      if (obs.hitPulse && obs.hitPulse > 0) {
        obs.hitPulse = Math.max(0, obs.hitPulse - 0.04 * dtScale);
      }
    }

    if (this.gameMode !== 'horde') {
      const livingBots = this.snakes.filter((s) => !s.isPlayer && !s.isDead && !s.isBoss);
      const targetCount = this.gameMode === 'boss_raid' ? 10 : this.botCountSetting || BOT_COUNT;
      if (livingBots.length < targetCount && Math.random() < 0.08 * dtScale) {
        this.spawnBot(Math.floor(Math.random() * BOT_NAMES.length));
      }
    }
  }

  private applyDamageToSnake(
    snake: Snake,
    damage: number,
    attackerId: string,
    cause: KillCause,
    abilityName?: string,
    hitAngle?: number
  ) {
    if (snake.isDead) return;
    const head = snake.segments[0];
    if (!head) return;

    if (this.gameMode === 'instant_death' && !snake.isBoss) {
      damage = 999;
    }

    // Phantom Phase Shift: intangible
    if (snake.isPhasing || (snake.archetype === 'phantom' && (snake.abilityActiveTimer || 0) > 0)) {
      return;
    }

    // Boss Raid Armor & Power Core damage
    if (snake.isBoss) {
      if (damage >= 900) damage = 180;
      if (snake.bossPhase === 3) damage *= 1.3;
      if (snake.bossCores) {
        for (const core of snake.bossCores) {
          if (!core.isDestroyed && Math.random() < 0.35) {
            core.hp -= damage;
            if (core.hp <= 0) {
              core.hp = 0;
              core.isDestroyed = true;
              damage += 240;
              this.damagePopups.push({
                id: this.nextEntityId++,
                x: head.x,
                y: head.y - 42,
                text: 'Core shattered -240',
                color: '#E8A32A',
                life: 55,
                maxLife: 55,
              });
              const seg = snake.segments[core.segIndex];
              if (seg) this.spawnShield(seg.x, seg.y);
            }
          }
        }
      }
    }

    // Passive resistances (Dragon Scales & Crystal Carapace)
    if (snake.archetype === 'dragon') {
      damage *= 0.65;
    } else if (snake.archetype === 'crystal') {
      damage *= 0.75;
    }

    // Devil Soul Harvest bonus on attacker
    if (attackerId) {
      const attacker = this.snakes.find((s) => s.id === attackerId);
      if (attacker && attacker.archetype === 'devil' && attacker.soulHarvestBonus) {
        damage *= 1 + Math.min(0.4, attacker.soulHarvestBonus);
      }
    }

    snake.lastDamageTakenTime = performance.now();
    snake.hitFlashTimer = 0.18;

    // Arena Shield Absorption
    if (snake.shieldHp && snake.shieldHp > 0) {
      if (snake.shieldHp >= damage) {
        snake.shieldHp -= damage;
        if (snake.isPlayer) playShieldDeflectSound();
        return;
      } else {
        damage -= snake.shieldHp;
        snake.shieldHp = 0;
        if (snake.isPlayer) playShieldDeflectSound();
      }
    }

    snake.hp -= damage;

    if (damage >= 12) {
      this.damagePopups.push({
        id: this.nextEntityId++,
        x: head.x + (Math.random() * 24 - 12),
        y: head.y - 20,
        text: `-${Math.round(damage)}`,
        color: '#E04F54',
        life: 26,
        maxLife: 26,
      });
    }

    if (snake.hp <= 0 && !snake.isDead) {
      this.killSnake(snake, attackerId, cause, abilityName);
    }
    void hitAngle;
  }

  private killSnake(victim: Snake, killerId: string, cause: KillCause, abilityName?: string) {
    // Phoenix Rebirth passive check (once per match)
    if (AbilitySystem.tryPhoenixRebirth(this.getAbilityContext(), victim)) {
      return;
    }

    victim.isDead = true;
    const head = victim.segments[0];

    const killer = this.snakes.find((s) => s.id === killerId);
    let killCash = 0;

    if (killer && !killer.isDead) {
      killer.kills++;
      killer.score += 250;

      // Kill streak tracking (12s window)
      killer.killStreak = (killer.killStreakTimer || 0) > 0 ? (killer.killStreak || 0) + 1 : 1;
      killer.killStreakTimer = 12;

      // Vampire passive: Crimson Feast lifesteal
      if (killer.archetype === 'vampire') {
        const heal = Math.min(killer.maxHp - killer.hp, 45);
        killer.hp += heal;
        for (let k = 0; k < 10; k++) {
          this.particles.push({
            x: killer.segments[0].x + (Math.random() - 0.5) * 28,
            y: killer.segments[0].y + (Math.random() - 0.5) * 28,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 3,
            color: '#dc2626',
            size: 4,
            life: 20,
            maxLife: 20,
            shape: 'bat',
          });
        }
      }

      // Devil passive: Soul Harvest momentum
      if (killer.archetype === 'devil') {
        killer.soulHarvestBonus = Math.min(0.4, (killer.soulHarvestBonus || 0) + 0.08);
      }

      if (killer.isPlayer) {
        killCash = 50;
        this.cameraShake = Math.max(this.cameraShake, 6);

        if (victim.isBountyTarget) {
          const bounty = victim.bountyValue || 350;
          killCash += bounty;
          playBountyClaimedSound();
          this.onBountyClaimed?.(victim.name, bounty);
          this.pushFeedbackBanner({
            kind: 'streak',
            title: `Bounty claimed +$${bounty}`,
            detail: victim.name,
            color: '#E8A32A',
          });
        }

        if (victim.isBoss) {
          const bossReward = 1500;
          killCash += bossReward;
          playBossDefeatedSound();
          this.waveAnnouncement = 'Apex Leviathan defeated';
          this.waveAnnouncementTimer = 4.5;
          this.onBossDefeated?.(victim.name, bossReward);
        }

        playKillSound();

        // Escalating kill streak banner + audio
        if (killer.killStreak >= 2) {
          const streakLabel =
            killer.killStreak === 2
              ? 'Double elimination'
              : killer.killStreak === 3
              ? 'Triple elimination'
              : `${killer.killStreak}x Unstoppable`;
          playStreakSound(killer.killStreak);
          this.pushFeedbackBanner({
            kind: 'streak',
            title: streakLabel,
            detail: abilityName ? `Via ${abilityName}` : 'Clean cutoff',
            color: '#E8A32A',
          });
        }

        updateMissionProgress('kills', 1);
        updateMissionProgress('earn_cash', killCash);
        this.onCashEarned?.(killCash, `Eliminated ${victim.name}`);
        this.onKill?.(victim.name, cause, killCash);

        this.damagePopups.push({
          id: this.nextEntityId++,
          x: head.x,
          y: head.y - 34,
          text: `+$${killCash}`,
          color: '#E8A32A',
          life: 48,
          maxLife: 48,
        });
      } else if (Math.random() < 0.35) {
        const botTaunts: EmoteType[] = ['gg', 'dust', 'target'];
        this.triggerEmote(killer.id, botTaunts[Math.floor(Math.random() * botTaunts.length)]);
      }
    }

    // Horde wave completion check
    if (this.gameMode === 'horde' && !victim.isPlayer) {
      const livingDrones = this.snakes.filter((s) => !s.isPlayer && !s.isDead && s.id !== victim.id);
      this.waveEnemiesRemaining = livingDrones.length;
      if (this.waveEnemiesRemaining <= 0) {
        const bonus = 250 * this.currentWave;
        playCashSound();
        if (this.playerSnake) this.playerSnake.score += bonus;
        this.onCashEarned?.(bonus, `Wave ${this.currentWave} cleared`);
        this.onWaveCleared?.(this.currentWave);
        this.pushFeedbackBanner({
          kind: 'levelup',
          title: `Wave ${this.currentWave} cleared`,
          detail: `+$${bonus} bounty`,
          color: '#38B778',
        });
        setTimeout(() => {
          if (this.isRunning && this.gameMode === 'horde') {
            this.initHordeWave(this.currentWave + 1);
          }
        }, 1500);
      }
    }

    // Kill feed entry
    this.killFeed.unshift({
      id: this.nextEntityId++,
      killer: killer ? killer.name : 'Arena',
      victim: victim.name,
      cause,
      abilityName,
      rewardCoins: killCash > 0 ? killCash : undefined,
      time: Date.now(),
    });
    if (this.killFeed.length > 5) this.killFeed.pop();

    // Drop luminous mass orbs along victim body (3.2s lifetime)
    const totalSegs = victim.segments.length;
    const step = Math.max(2, Math.floor(totalSegs / 18));
    const valueMultiplier = Math.max(1.5, Math.min(6, step * 1.2));
    for (let i = 0; i < totalSegs; i += step) {
      const seg = victim.segments[i];
      this.spawnFood(seg.x, seg.y, true, 3.2, valueMultiplier);
    }

    // Cash coin drops
    const cashCoinCount = killer && killer.isPlayer ? 5 : 3;
    for (let c = 0; c < cashCoinCount; c++) {
      this.spawnCashCoin(head.x + (Math.random() * 80 - 40), head.y + (Math.random() * 80 - 40), 10);
    }
    if (victim.isBountyTarget) {
      for (let c = 0; c < 8; c++) {
        this.spawnCashCoin(head.x + (Math.random() * 120 - 60), head.y + (Math.random() * 120 - 60), 20);
      }
    }
    if (victim.isBoss) {
      for (let c = 0; c < 20; c++) {
        this.spawnCashCoin(head.x + (Math.random() * 240 - 120), head.y + (Math.random() * 240 - 120), 25);
      }
      this.spawnShield(head.x, head.y - 60);
    }

    // Bespoke 16-snake archetype pixel death VFX
    this.pixelVfx.spawnArchetypeDeath(victim, this.getVfxQuality());

    // Preserve player-equipped custom collectible death effects for player-involved eliminations
    if (killer?.isPlayer || victim.isPlayer) {
      const effectType: DeathEffectType =
        victim.archetype === 'vampire'
          ? 'retro-arcade-ghost'
          : killer?.deathEffectId || victim.deathEffectId || 'retro-pixel-kaboom';
      emitDeathEffect(effectType, head.x, head.y, this.explosions, this.particles, () => this.nextEntityId++);
    }

    if (victim.isPlayer) {
      this.cameraShake = 10;
      recordPlayerScore(victim.name, victim.score, victim.kills, victim.skinId);
      this.onPlayerDeath?.({
        score: victim.score,
        kills: victim.kills,
        coins: Math.floor(victim.score / 15) + victim.kills * 20,
        length: Math.floor(victim.length),
        abilitiesUsed: this.sessionAbilitiesUsed,
        nearMisses: this.sessionNearMisses,
      });
    }
  }

  private updateExplosions(dt: number) {
    const ms = dt * 1000;
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const exp = this.explosions[i];
      exp.elapsed += ms;
      if (exp.elapsed >= exp.duration) this.explosions.splice(i, 1);
    }
  }

  private updateTrailHazards(dt: number) {
    for (let i = this.trailHazards.length - 1; i >= 0; i--) {
      const hazard = this.trailHazards[i];
      hazard.duration -= dt;
      if (hazard.duration <= 0) {
        this.trailHazards.splice(i, 1);
        continue;
      }

      for (const snake of this.snakes) {
        if (snake.isDead || snake.id === hazard.ownerId) continue;
        if (snake.invincibleTimer && snake.invincibleTimer > 0) continue;
        if (snake.isPhasing) continue;

        const head = snake.segments[0];
        const d = Math.hypot(head.x - hazard.x, head.y - hazard.y);
        if (d < hazard.radius + 14) {
          if (hazard.type === 'fire') {
            this.applyDamageToSnake(snake, 26 * dt, hazard.ownerId, 'hazard', 'Cinder Wake');
          } else if (hazard.type === 'ice' && snake.archetype !== 'frost') {
            snake.freezeLevel = Math.min(4, (snake.freezeLevel || 0) + 1);
            snake.freezeTimer = Math.max(snake.freezeTimer || 0, 0.7);
          } else if (hazard.type === 'toxic' && snake.archetype !== 'venom') {
            snake.poisonTimer = Math.max(snake.poisonTimer || 0, 2.2);
            snake.poisonDamagePerSec = 22;
            snake.poisonAttackerId = hazard.ownerId;
            snake.isBoosting = false;
          }
        }
      }
    }
  }

  private updateSnakes(dt: number, dtScale: number, abilityCtx: AbilityEngineContext) {
    for (let idx = 0; idx < this.snakes.length; idx++) {
      const snake = this.snakes[idx];
      if (snake.isDead) continue;

      if (snake.invincibleTimer && snake.invincibleTimer > 0) {
        snake.invincibleTimer = Math.max(0, snake.invincibleTimer - dtScale);
      }
      if (snake.spawnAnimTimer && snake.spawnAnimTimer > 0) {
        snake.spawnAnimTimer = Math.max(0, snake.spawnAnimTimer - dt);
      }
      if (snake.hitFlashTimer && snake.hitFlashTimer > 0) {
        snake.hitFlashTimer = Math.max(0, snake.hitFlashTimer - dt);
      }
      if (snake.levelUpPulseTimer && snake.levelUpPulseTimer > 0) {
        snake.levelUpPulseTimer = Math.max(0, snake.levelUpPulseTimer - dt);
      }
      if (snake.nearMissCooldown && snake.nearMissCooldown > 0) {
        snake.nearMissCooldown = Math.max(0, snake.nearMissCooldown - dt);
      }
      if (snake.killStreakTimer && snake.killStreakTimer > 0) {
        snake.killStreakTimer = Math.max(0, snake.killStreakTimer - dt);
        if (snake.killStreakTimer === 0) snake.killStreak = 0;
      }

      // 1. Positional Bot AI
      if (!snake.isPlayer && !snake.isBoss) {
        this.updateBotAI(snake, dtScale);
      }

      // 2. Smooth Delta-Time Normalized Turning with Class & Debuff Modifiers
      const archetype = snake.archetype || 'cyber';
      const isSkillActive = (snake.abilityActiveTimer || 0) > 0;
      let turnMult = 1.0;
      if (archetype === 'cyber') turnMult *= 1.14;
      if (archetype === 'devil' && isSkillActive) turnMult *= 1.35;
      if (archetype === 'robot' && isSkillActive) turnMult *= 1.30;
      if (archetype === 'angel' && isSkillActive) turnMult *= 0.48; // Wide radiant dash arc
      if (snake.empDisruptTimer && snake.empDisruptTimer > 0) turnMult *= 0.55;
      if (snake.stunTimer && snake.stunTimer > 0) turnMult *= 0.35;
      if (snake.chronoSlowTimer && snake.chronoSlowTimer > 0) turnMult *= 0.55;

      let diff = snake.targetAngle - snake.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;

      const maxTurn = 0.125 * turnMult * dtScale;
      const stepTurn = Math.max(-maxTurn, Math.min(maxTurn, diff));
      snake.angle += stepTurn;
      snake.turnRate = stepTurn / Math.max(0.001, dtScale);

      // 3. Speed & Skill Modifiers
      let currentSpeed = snake.baseSpeed;
      if (archetype === 'crystal') currentSpeed *= 0.94;

      if (archetype === 'angel' && isSkillActive) {
        currentSpeed *= getSnakeAbilityConfig('angel').params.strength;
      } else if (archetype === 'devil' && isSkillActive) {
        currentSpeed *= getSnakeAbilityConfig('devil').params.strength;
      } else if (archetype === 'robot') {
        if (isSkillActive) currentSpeed *= getSnakeAbilityConfig('robot').params.strength;
        else if (snake.isOverheated) currentSpeed *= 0.8;
      } else if (archetype === 'phantom' && isSkillActive) {
        currentSpeed *= getSnakeAbilityConfig('phantom').params.strength;
      } else if (archetype === 'vampire' && isSkillActive) {
        // Bonus pursuit speed when heading toward Blood Hunt prey
        let towardPrey = 1.12;
        if (snake.bloodHuntTargetId) {
          const prey = this.snakes.find((s) => s.id === snake.bloodHuntTargetId && !s.isDead);
          if (prey) {
            const toPrey = Math.atan2(prey.y - snake.y, prey.x - snake.x);
            let aDiff = Math.abs(toPrey - snake.angle);
            while (aDiff > Math.PI) aDiff = Math.PI * 2 - aDiff;
            if (aDiff < 1.1) towardPrey = getSnakeAbilityConfig('vampire').params.strength;
          }
        }
        currentSpeed *= towardPrey;
      }

      // Status Slows
      if (snake.freezeLevel && snake.freezeLevel > 0) {
        currentSpeed *= Math.max(0.55, 1 - snake.freezeLevel * 0.1);
      }
      if (snake.chronoSlowTimer && snake.chronoSlowTimer > 0) {
        currentSpeed *= 0.5;
      }
      if (snake.stunTimer && snake.stunTimer > 0) {
        currentSpeed *= 0.35;
      }

      // Boosting (blocked only when stunned or EMP-disrupted)
      const canBoost =
        snake.isBoosting &&
        snake.length > 8 &&
        !(snake.stunTimer && snake.stunTimer > 0) &&
        !(snake.empDisruptTimer && snake.empDisruptTimer > 0);

      if (canBoost) {
        currentSpeed = Math.max(currentSpeed, snake.boostSpeed * (archetype === 'robot' && isSkillActive ? 1.2 : 1.0));
        const tail = snake.segments[snake.segments.length - 1];
        const prev = snake.segments[Math.max(0, snake.segments.length - 2)];
        const exhaustAngle = Math.atan2(tail.y - prev.y, tail.x - prev.x);

        if (Math.random() < 0.72 * dtScale) {
          const pAngle = exhaustAngle + (Math.random() - 0.5) * 0.6;
          const pSpeed = 3.2 + Math.random() * 4.2;
          this.particles.push({
            x: tail.x,
            y: tail.y,
            vx: Math.cos(pAngle) * pSpeed,
            vy: Math.sin(pAngle) * pSpeed,
            color: Math.random() > 0.45 ? '#E8A32A' : snake.accentColor || '#38bdf8',
            size: Math.random() * 2.6 + 1.8,
            life: 14 + Math.floor(Math.random() * 7),
            maxLife: 21,
            shape: 'circle',
          });
        }

        const drainMult = archetype === 'devil' ? Math.max(0.7, 1 - (snake.soulHarvestBonus || 0)) : 1.0;
        snake.length = Math.max(8, snake.length - 1.1 * drainMult * dt);
      }

      // Active Emote decay
      if (snake.activeEmote && snake.activeEmote.timer > 0) {
        snake.activeEmote.timer -= dt;
        if (snake.activeEmote.timer <= 0) snake.activeEmote = null;
      }

      // Custom Trail Emission
      if (snake.trailId && snake.trailId !== 'none' && snake.segments.length > 2) {
        this.emitCosmeticTrail(snake, idx, dtScale);
      }

      // Move Head
      snake.speed = currentSpeed;
      snake.x += Math.cos(snake.angle) * currentSpeed * dtScale;
      snake.y += Math.sin(snake.angle) * currentSpeed * dtScale;

      // Arena Perimeter Soft Deflection
      const padding = 22;
      if (snake.x < padding) {
        snake.x = padding;
        snake.targetAngle = 0;
      } else if (snake.x > WORLD_SIZE - padding) {
        snake.x = WORLD_SIZE - padding;
        snake.targetAngle = Math.PI;
      }
      if (snake.y < padding) {
        snake.y = padding;
        snake.targetAngle = Math.PI / 2;
      } else if (snake.y > WORLD_SIZE - padding) {
        snake.y = WORLD_SIZE - padding;
        snake.targetAngle = -Math.PI / 2;
      }

      // Shield timer decay
      if (snake.shieldTimer && snake.shieldTimer > 0) {
        snake.shieldTimer -= dt;
        if (snake.shieldTimer <= 0) snake.shieldHp = 0;
      }

      // Obstacle Deflection (Phantom Phase Shift passes cleanly through obstacles)
      const isPhasingObstacle =
        snake.isPhasing || (archetype === 'phantom' && isSkillActive);
      if (!isPhasingObstacle) {
        for (const obs of this.obstacles) {
          if (obs.shape === 'circle' && obs.radius) {
            const d = Math.hypot(snake.x - obs.x, snake.y - obs.y);
            const minDist = obs.radius + 18;
            if (d < minDist && d > 0.001) {
              const pushAngle = Math.atan2(snake.y - obs.y, snake.x - obs.x);
              snake.x = obs.x + Math.cos(pushAngle) * minDist;
              snake.y = obs.y + Math.sin(pushAngle) * minDist;
              obs.hitPulse = Math.max(obs.hitPulse || 0, 0.35);
            }
          } else if (obs.shape === 'rect' && obs.width && obs.height) {
            const halfW = obs.width / 2 + 18;
            const halfH = obs.height / 2 + 18;
            const dx = snake.x - obs.x;
            const dy = snake.y - obs.y;
            if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
              const overlapX = halfW - Math.abs(dx);
              const overlapY = halfH - Math.abs(dy);
              if (overlapX < overlapY) {
                snake.x = obs.x + (dx > 0 ? halfW : -halfW);
              } else {
                snake.y = obs.y + (dy > 0 ? halfH : -halfH);
              }
              obs.hitPulse = Math.max(obs.hitPulse || 0, 0.35);
            }
          }
        }
      }

      // Update Segments & AABB (smooth follow kinematics)
      const head = snake.segments[0];
      head.x = snake.x;
      head.y = snake.y;
      head.angle = snake.angle;

      let sMinX = head.x;
      let sMaxX = head.x;
      let sMinY = head.y;
      let sMaxY = head.y;

      const segDist = 14;
      for (let i = 1; i < snake.segments.length; i++) {
        const prev = snake.segments[i - 1];
        const cur = snake.segments[i];
        const dx = prev.x - cur.x;
        const dy = prev.y - cur.y;
        const dist = Math.hypot(dx, dy);

        if (dist > segDist) {
          const ratio = (dist - segDist) / dist;
          cur.x += dx * ratio;
          cur.y += dy * ratio;
          cur.angle = Math.atan2(dy, dx);
        }

        if (cur.x < sMinX) sMinX = cur.x;
        else if (cur.x > sMaxX) sMaxX = cur.x;
        if (cur.y < sMinY) sMinY = cur.y;
        else if (cur.y > sMaxY) sMaxY = cur.y;
      }

      snake.minX = sMinX;
      snake.maxX = sMaxX;
      snake.minY = sMinY;
      snake.maxY = sMaxY;

      // Dynamic length growth & milestone level-up feedback
      const targetSegments = Math.floor(snake.length);
      while (snake.segments.length < targetSegments) {
        const tail = snake.segments[snake.segments.length - 1];
        snake.segments.push({
          x: tail.x - Math.cos(tail.angle) * segDist,
          y: tail.y - Math.sin(tail.angle) * segDist,
          angle: tail.angle,
        });
      }
      while (snake.segments.length > targetSegments && snake.segments.length > 6) {
        snake.segments.pop();
      }

      const newGrowthLevel = Math.max(1, Math.floor(snake.length / 10));
      if (newGrowthLevel > (snake.growthLevel || 1)) {
        snake.growthLevel = newGrowthLevel;
        snake.levelUpPulseTimer = 0.72;
        if (snake.isPlayer) {
          playLevelUpSound();
          this.pixelVfx.spawnSpecialEvent('levelup', snake, this.getVfxQuality());
          this.pushFeedbackBanner({
            kind: 'levelup',
            title: `Growth Lv.${newGrowthLevel}`,
            detail: `${Math.floor(snake.length)} length`,
            color: '#38B778',
          });
        }
      }

      // Tick Archetype Skills & Passives
      AbilitySystem.tickSnake(abilityCtx, snake, dt);

      if (snake.isPlayer) {
        updateMissionProgress('reach_length', Math.floor(snake.length), 'max');
        updateMissionProgress('reach_score', snake.score, 'max');
      }
    }

    // Refresh Spatial Grid with updated positions before Head-to-Body Collision & Near-Miss checks
    this.rebuildSpatialGrids();

    for (const snake of this.snakes) {
      if (snake.isDead) continue;
      this.checkSnakeCollisions(snake, abilityCtx);
    }
  }

  private emitCosmeticTrail(snake: Snake, idx: number, dtScale: number) {
    const tail = snake.segments[snake.segments.length - 1];
    const prev = snake.segments[Math.max(0, snake.segments.length - 2)];
    const trailAngle = Math.atan2(tail.y - prev.y, tail.x - prev.x);
    const emitChance = (snake.isBoosting ? 0.75 : 0.35) * dtScale;
    if (Math.random() >= emitChance) return;

    const trailType = snake.trailId;
    const pAngle = trailAngle + (Math.random() - 0.5) * 0.65;
    const pSpeed = (snake.isBoosting ? 4.2 : 2.2) + Math.random() * 1.8;

    if (trailType === 'matrix') {
      this.particles.push({
        x: tail.x + (Math.random() - 0.5) * 10,
        y: tail.y + (Math.random() - 0.5) * 10,
        vx: Math.cos(pAngle) * pSpeed * 0.4,
        vy: Math.sin(pAngle) * pSpeed * 0.4 + 1.1,
        color: '#22c55e',
        size: 4,
        life: 18,
        maxLife: 18,
        shape: 'binary',
        text: Math.random() > 0.5 ? '1' : '0',
      });
    } else if (trailType === 'lightning') {
      this.particles.push({
        x: tail.x + (Math.random() - 0.5) * 10,
        y: tail.y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 3.5,
        vy: (Math.random() - 0.5) * 3.5,
        color: Math.random() > 0.5 ? '#06b6d4' : '#38bdf8',
        size: 3.5,
        life: 14,
        maxLife: 14,
        shape: 'lightning',
      });
    } else if (trailType === 'rainbow') {
      const colors = ['#f43f5e', '#ec4899', '#a855f7', '#6366f1', '#06b6d4', '#10b981', '#facc15'];
      this.particles.push({
        x: tail.x + (Math.random() - 0.5) * 8,
        y: tail.y + (Math.random() - 0.5) * 8,
        vx: Math.cos(pAngle) * pSpeed,
        vy: Math.sin(pAngle) * pSpeed,
        color: colors[Math.floor((Date.now() / 150 + idx) % colors.length)],
        size: Math.random() * 3.5 + 2.5,
        life: 20,
        maxLife: 20,
        shape: 'star',
      });
    } else if (trailType === 'fire') {
      this.particles.push({
        x: tail.x + (Math.random() - 0.5) * 8,
        y: tail.y + (Math.random() - 0.5) * 8,
        vx: Math.cos(pAngle) * pSpeed,
        vy: Math.sin(pAngle) * pSpeed - 0.8,
        color: Math.random() > 0.4 ? '#f97316' : '#ef4444',
        size: Math.random() * 3.5 + 2.5,
        life: 16,
        maxLife: 16,
        shape: 'retro-flame-pixel',
      });
    } else if (trailType === 'bubbles') {
      this.particles.push({
        x: tail.x + (Math.random() - 0.5) * 10,
        y: tail.y + (Math.random() - 0.5) * 10,
        vx: Math.cos(pAngle) * pSpeed * 0.5,
        vy: Math.sin(pAngle) * pSpeed * 0.5 - 0.7,
        color: Math.random() > 0.5 ? '#38bdf8' : '#60a5fa',
        size: Math.random() * 3.5 + 2.5,
        life: 22,
        maxLife: 22,
        shape: 'bubble',
      });
    } else if (trailType === 'stardust') {
      this.particles.push({
        x: tail.x + (Math.random() - 0.5) * 10,
        y: tail.y + (Math.random() - 0.5) * 10,
        vx: Math.cos(pAngle) * pSpeed * 0.6,
        vy: Math.sin(pAngle) * pSpeed * 0.6,
        color: Math.random() > 0.5 ? '#facc15' : '#c084fc',
        size: Math.random() * 4 + 2.5,
        life: 22,
        maxLife: 22,
        shape: 'star',
      });
    }
  }

  /**
   * Head-to-Body Cutoff Collisions + Crystal Shield Deflection + Angel Dash Graze Grace
   * + Player Near-Miss Close Dodge Rewards.
   */
  private checkSnakeCollisions(snake: Snake, abilityCtx: AbilityEngineContext) {
    if (snake.isDead) return;
    if (snake.invincibleTimer && snake.invincibleTimer > 0) return;
    if (snake.isPhasing || (snake.archetype === 'phantom' && (snake.abilityActiveTimer || 0) > 0)) return;

    const head = snake.segments[0];
    const isAngelDashing = snake.archetype === 'angel' && (snake.abilityActiveTimer || 0) > 0;
    const reach = isAngelDashing ? 16 : 22;
    const reachSq = reach * reach;
    const nearMissReach = 46;
    const nearMissSq = nearMissReach * nearMissReach;

    const nearbySegments = this.segmentGrid.query(head.x, head.y, nearMissReach + 8);
    let grazedClose = false;

    for (let i = 0; i < nearbySegments.length; i++) {
      const segItem = nearbySegments[i];
      if (segItem.snakeId === snake.id || segItem.segIndex === 0) continue;

      const other = this.snakes.find((s) => s.id === segItem.snakeId);
      if (!other || other.isDead) continue;
      if (other.isPhasing || (other.archetype === 'phantom' && (other.abilityActiveTimer || 0) > 0)) continue;

      const dx = head.x - segItem.x;
      const dy = head.y - segItem.y;
      const distSq = dx * dx + dy * dy;

      if (distSq < reachSq) {
        // Boss Raid: hitting a boss core while boosting / skill active damages the boss instead of instant player death if shielded
        if (other.isBoss && snake.shieldHp && snake.shieldHp > 0) {
          snake.shieldHp = 0;
          snake.invincibleTimer = 35;
          this.applyDamageToSnake(other, 140, snake.id, 'cutoff', 'Shield Ram');
          playShieldDeflectSound();
          return;
        }

        // Crystal Shield: deflect 1 lethal body collision safely!
        if (AbilitySystem.tryCrystalCrashDeflect(abilityCtx, snake, segItem.x, segItem.y)) {
          return;
        }

        this.killSnake(snake, other.id, other.isBoss ? 'boss' : 'cutoff');
        return;
      }

      if (snake.isPlayer && distSq < nearMissSq) {
        grazedClose = true;
      }
    }

    // Skillful Close Dodge feedback when weaving tightly past rival bodies at speed
    if (
      snake.isPlayer &&
      grazedClose &&
      (snake.nearMissCooldown || 0) <= 0 &&
      (snake.isBoosting || snake.speed > snake.baseSpeed * 1.15)
    ) {
      snake.nearMissCooldown = 2.4;
      snake.score += 15;
      this.sessionNearMisses++;
      playNearMissSound();
      this.pushFeedbackBanner({
        kind: 'dodge',
        title: 'Close dodge +15',
        color: '#38B778',
      });
    }
  }

  /**
   * Skill-Based Positional Bot AI (Zero guns!):
   * - Evades arena walls, monolith obstacles, rival bodies, and Ninja Shadow Clones
   * - Avoids active Frost Fields, Toxic Trails, and Thunder Strike telegraphs
   * - Hunts high-value orbs & attempts tactical boost cutoffs on nearby rivals
   * - Uses archetype signature abilities intelligently in combat situations
   */
  private updateBotAI(bot: Snake, dtScale: number) {
    bot.botTurnTimer = (bot.botTurnTimer || 0) - dtScale;
    bot.botBoostTimer = Math.max(0, (bot.botBoostTimer || 0) - dtScale);
    if (bot.botBoostTimer <= 0) bot.isBoosting = false;

    if (bot.botTurnTimer > 0) return;
    const thinkRate = this.botDifficulty === 'nightmare' ? 7 : this.botDifficulty === 'casual' ? 18 : 12;
    bot.botTurnTimer = thinkRate + Math.random() * 8;

    const head = bot.segments[0];

    // 1. Wall avoidance
    const wallDist = 230;
    if (bot.x < wallDist) {
      bot.targetAngle = (Math.random() - 0.5) * 0.6;
      return;
    } else if (bot.x > WORLD_SIZE - wallDist) {
      bot.targetAngle = Math.PI + (Math.random() - 0.5) * 0.6;
      return;
    } else if (bot.y < wallDist) {
      bot.targetAngle = Math.PI / 2 + (Math.random() - 0.5) * 0.6;
      return;
    } else if (bot.y > WORLD_SIZE - wallDist) {
      bot.targetAngle = -Math.PI / 2 + (Math.random() - 0.5) * 0.6;
      return;
    }

    // 2. Evade upcoming snake bodies & Ninja Shadow Clones directly ahead
    const lookX = head.x + Math.cos(bot.angle) * 115;
    const lookY = head.y + Math.sin(bot.angle) * 115;
    const aheadSegs = this.segmentGrid.query(lookX, lookY, 95);
    for (let i = 0; i < aheadSegs.length; i++) {
      const seg = aheadSegs[i];
      if (seg.snakeId === bot.id) continue;
      bot.targetAngle = Math.atan2(head.y - seg.y, head.x - seg.x) + (Math.random() - 0.5) * 0.45;
      // Defensive abilities when threatened closely
      if (
        (bot.abilityCooldownTimer || 0) <= 0 &&
        (bot.archetype === 'phantom' ||
          bot.archetype === 'crystal' ||
          bot.archetype === 'cyber' ||
          bot.archetype === 'blackhole' ||
          bot.archetype === 'ninja') &&
        Math.random() < (this.botDifficulty === 'nightmare' ? 0.55 : 0.25)
      ) {
        this.triggerActiveAbility(bot);
      }
      return;
    }

    // React to Ninja Shadow Clones so deception genuinely tricks AI!
    for (const clone of this.shadowClones) {
      if (clone.ownerId === bot.id) continue;
      const d = Math.hypot(clone.x - lookX, clone.y - lookY);
      if (d < 120) {
        bot.targetAngle = Math.atan2(head.y - clone.y, head.x - clone.x);
        return;
      }
    }

    // 3. Avoid active Thunder Strike telegraphs & Frost Fields
    for (const z of this.abilityZones) {
      if (z.ownerId === bot.id) continue;
      if (z.type === 'thunder_strike' || z.type === 'frost_field' || z.type === 'gravity_well') {
        const d = Math.hypot(head.x - z.x, head.y - z.y);
        if (d < z.radius + 40) {
          bot.targetAngle = Math.atan2(head.y - z.y, head.x - z.x);
          if (bot.length > 10 && this.botDifficulty !== 'casual') {
            bot.isBoosting = true;
            bot.botBoostTimer = 18;
          }
          return;
        }
      }
    }

    // 4. Obstacle avoidance
    for (const obs of this.obstacles) {
      const obsR = obs.radius || Math.max(obs.width || 60, obs.height || 60) / 2;
      const d = Math.hypot(bot.x - obs.x, bot.y - obs.y);
      if (d < obsR + 85) {
        bot.targetAngle = Math.atan2(bot.y - obs.y, bot.x - obs.x) + (Math.random() - 0.5) * 0.5;
        return;
      }
    }

    // 5. Opportunistic Cutoff Attack & Contextual Skill Activation
    let closestRival: Snake | null = null;
    let closestDist = this.botDifficulty === 'nightmare' ? 420 : 300;
    for (const other of this.snakes) {
      if (other.isDead || other.id === bot.id || (other.cloakTimer || 0) > 0) continue;
      const d = Math.hypot(other.x - bot.x, other.y - bot.y);
      if (d < closestDist) {
        closestDist = d;
        closestRival = other;
      }
    }

    if (closestRival) {
      // Trigger offensive/control skills when in effective range
      if (
        (bot.abilityCooldownTimer || 0) <= 0 &&
        closestDist < 260 &&
        Math.random() < (this.botDifficulty === 'nightmare' ? 0.22 : this.botDifficulty === 'casual' ? 0.05 : 0.12)
      ) {
        this.triggerActiveAbility(bot);
      }

      // Predict ahead of rival head to attempt a classic Snake.io cutoff
      if (this.botDifficulty !== 'casual' && bot.length > 12 && closestDist < 260 && Math.random() < 0.42) {
        const leadX = closestRival.x + Math.cos(closestRival.angle) * 110;
        const leadY = closestRival.y + Math.sin(closestRival.angle) * 110;
        bot.targetAngle = Math.atan2(leadY - bot.y, leadX - bot.x);
        bot.isBoosting = true;
        bot.botBoostTimer = 22;
        return;
      }
    }

    // 6. Seek nearest Shield orb if unshielded
    if ((!bot.shieldHp || bot.shieldHp <= 0) && this.shields.length > 0) {
      for (const sh of this.shields) {
        if (Math.hypot(sh.x - bot.x, sh.y - bot.y) < 380) {
          bot.targetAngle = Math.atan2(sh.y - bot.y, sh.x - bot.x);
          return;
        }
      }
    }

    // 7. Forage richest nearby orb (prioritize special drops & cash coins)
    let bestFood: FoodItem | null = null;
    let bestScore = -1;
    const nearbyFoods = this.foodGrid.query(bot.x, bot.y, 440);
    for (let i = 0; i < nearbyFoods.length; i++) {
      const f = nearbyFoods[i].food;
      const d = Math.hypot(f.x - bot.x, f.y - bot.y) + 20;
      const weight = (f.isSpecial ? 3.5 : 1) / d;
      if (weight > bestScore) {
        bestScore = weight;
        bestFood = f;
      }
    }

    if (bestFood) {
      bot.targetAngle = Math.atan2(bestFood.y - bot.y, bestFood.x - bot.x);
    }
  }

  private checkPickups() {
    if (this.foods.length === 0 && this.shields.length === 0) return;

    const vfxQuality = this.getVfxQuality();
    const eaters: Array<{ snake: Snake; head: { x: number; y: number }; reach: number }> = [];
    for (let i = 0; i < this.snakes.length; i++) {
      const s = this.snakes[i];
      if (!s.isDead && s.segments.length > 0) {
        eaters.push({
          snake: s,
          head: s.segments[0],
          reach: 23 + Math.min(s.length * 0.14, 15),
        });
      }
    }
    if (eaters.length === 0) return;

    const eatenFoodIds = new Set<number>();
    for (let eIdx = 0; eIdx < eaters.length; eIdx++) {
      const { snake, head, reach } = eaters[eIdx];
      const nearbyFoods = this.foodGrid.query(head.x, head.y, reach + 18);

      for (let fIdx = 0; fIdx < nearbyFoods.length; fIdx++) {
        const item = nearbyFoods[fIdx];
        if (eatenFoodIds.has(item.id)) continue;
        const food = item.food;
        const totalReach = reach + food.radius;
        const dx = head.x - food.x;
        const dy = head.y - food.y;
        if (dx * dx + dy * dy < totalReach * totalReach) {
          eatenFoodIds.add(item.id);

          // Crisp matching-color pixel orb collection burst
          this.pixelVfx.spawnOrbCollect(
            food.x,
            food.y,
            food.color,
            !!food.isSpecial,
            !!food.isCashCoin,
            snake.isPlayer,
            vfxQuality
          );

          // Spawn smooth 110ms magnetic collection arc into snake mouth
          if (this.collectingOrbs.length < 48) {
            this.collectingOrbs.push({
              id: this.nextEntityId++,
              startX: food.x,
              startY: food.y,
              x: food.x,
              y: food.y,
              targetSnakeId: snake.id,
              color: food.color,
              radius: food.radius,
              isCashCoin: food.isCashCoin,
              elapsed: 0,
              duration: 0.11,
            });
          }

          if (food.isCashCoin) {
            const cash = food.cashValue || 10;
            if (snake.isPlayer) {
              playCashSound();
              updateMissionProgress('earn_cash', cash);
              this.onCashEarned?.(cash, 'Cash Coin');
              this.damagePopups.push({
                id: this.nextEntityId++,
                x: head.x + (Math.random() * 16 - 8),
                y: head.y - 24,
                text: `+$${cash}`,
                color: '#E8A32A',
                life: 36,
                maxLife: 36,
              });
            }
            snake.score += 25;
          } else {
            const mult = this.gameMode === 'pellet_rush' ? 3 : 1;
            const alienMult = snake.archetype === 'alien' ? 1.1 : 1.0;
            snake.length += (food.isSpecial ? 0.8 : 0.25) * mult * alienMult;
            snake.score += Math.round((food.isSpecial ? 15 : 3) * mult);
            if (snake.hp < snake.maxHp) {
              snake.hp = Math.min(snake.maxHp, snake.hp + (food.isSpecial ? 6 : 2));
            }
            if (snake.isPlayer) playEatSound();
          }
        }
      }
    }

    if (eatenFoodIds.size > 0) {
      this.foods = this.foods.filter((f) => !eatenFoodIds.has(f.id));
    }

    // Arena Shield Orb Pickups
    for (let eIdx = 0; eIdx < eaters.length; eIdx++) {
      const { snake, head, reach: eatRadius } = eaters[eIdx];
      for (let i = this.shields.length - 1; i >= 0; i--) {
        const shield = this.shields[i];
        const reach = eatRadius + shield.radius;
        const dx = head.x - shield.x;
        const dy = head.y - shield.y;
        if (dx * dx + dy * dy < reach * reach) {
          snake.shieldHp = Math.min(100, (snake.shieldHp || 0) + shield.shieldAmount);
          snake.maxShieldHp = 100;
          snake.shieldTimer = 30;

          if (snake.isPlayer) {
            playShieldPickupSound();
            this.damagePopups.push({
              id: this.nextEntityId++,
              x: head.x,
              y: head.y - 28,
              text: 'Shield +100',
              color: '#4DA6E8',
              life: 44,
              maxLife: 44,
            });
            for (let k = 0; k < 12; k++) {
              const a = (k / 12) * Math.PI * 2;
              this.particles.push({
                x: head.x,
                y: head.y,
                vx: Math.cos(a) * 3.8,
                vy: Math.sin(a) * 3.8,
                color: '#4DA6E8',
                size: 3.5,
                life: 18,
                maxLife: 18,
                shape: 'circle',
              });
            }
          }
          this.shields.splice(i, 1);
        }
      }
    }
  }

  private updateCollectingOrbs(dt: number) {
    for (let i = this.collectingOrbs.length - 1; i >= 0; i--) {
      const orb = this.collectingOrbs[i];
      orb.elapsed += dt;
      if (orb.elapsed >= orb.duration) {
        this.collectingOrbs.splice(i, 1);
        continue;
      }
      const target = this.snakes.find((s) => s.id === orb.targetSnakeId && !s.isDead);
      if (!target || target.segments.length === 0) {
        this.collectingOrbs.splice(i, 1);
        continue;
      }
      const t = orb.elapsed / orb.duration;
      const ease = 1 - Math.pow(1 - t, 3);
      const h = target.segments[0];
      orb.x = orb.startX + (h.x - orb.startX) * ease;
      orb.y = orb.startY + (h.y - orb.startY) * ease;
    }
  }

  private updateEffects(dtScale: number) {
    if (this.particles.length > 220) {
      this.particles.splice(0, this.particles.length - 220);
    }

    const drag = Math.pow(0.975, dtScale);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dtScale;
      p.y += p.vy * dtScale;
      p.vx *= drag;
      p.vy *= drag;

      if (p.shape === 'retro-ghost') {
        p.vy -= 0.04 * dtScale;
        p.vx += Math.sin(p.life * 0.25) * 0.06 * dtScale;
      } else if (p.shape === 'retro-coin' || p.shape === 'dollar') {
        p.vy += 0.06 * dtScale;
      } else if (p.shape === 'retro-voxel') {
        p.vy += 0.08 * dtScale;
      } else if (p.shape === 'retro-flame-pixel') {
        p.vy -= 0.03 * dtScale;
      } else if (p.shape === 'retro-slime') {
        p.vy += 0.04 * dtScale;
      }

      if (p.rotation !== undefined && p.vRot !== undefined) {
        p.rotation += p.vRot * dtScale;
      }
      p.life -= dtScale;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.damagePopups.length > 32) {
      this.damagePopups.splice(0, this.damagePopups.length - 32);
    }

    for (let i = this.damagePopups.length - 1; i >= 0; i--) {
      const dp = this.damagePopups[i];
      dp.y -= 0.75 * dtScale;
      dp.life -= dtScale;
      if (dp.life <= 0) this.damagePopups.splice(i, 1);
    }

    for (let i = 0; i < this.foods.length; i++) {
      this.foods[i].pulsePhase += 0.055 * dtScale;
    }
    for (let i = 0; i < this.shields.length; i++) {
      this.shields[i].pulsePhase += 0.045 * dtScale;
    }
  }

  public getLeaderboard() {
    return [...this.snakes]
      .filter((s) => !s.isDead)
      .sort((a, b) => b.score - a.score)
      .slice(0, 7)
      .map((s, idx) => ({
        id: s.id,
        rank: idx + 1,
        name: s.name,
        score: s.score,
        length: Math.floor(s.length),
        kills: s.kills,
        isPlayer: s.isPlayer,
      }));
  }
}
