import React, { useState, useEffect } from 'react';
import {
  Snake,
  LootItem,
  KillNotification,
  MapObstacle,
  ShieldPowerup,
  HudLayoutConfig,
  GameMode,
  EmoteType,
  BossRaidInfo,
  BountyInfo,
} from '../types';
import { VirtualJoystick } from './VirtualJoystick';
import { FireControl } from './FireControl';
import { AbilityButton } from './AbilityButton';
import { Minimap } from './Minimap';
import { HudCustomizerModal } from './HudCustomizerModal';
import { EmoteBar } from './EmoteBar';
import { SnakeAvatar } from './SnakeAvatar';
import { ModeEmblem, WeaponArtwork } from './ui/OrdnancePrimitives';
import { GAME_ART } from '../utils/uiAssets';
import { loadHudLayout } from '../utils/hudLayout';
import { WEAPONS } from '../utils/weapons';
import {
  Trophy,
  Swords,
  Volume2,
  VolumeX,
  Home,
  Maximize,
  Minimize,
  ChevronDown,
  ChevronUp,
  Target,
  Shield,
  Sliders,
  Activity,
  Navigation,
} from 'lucide-react';
import { getSoundMuted, setSoundMuted } from '../utils/audio';
import { useFpsDetector } from '../utils/fpsDetector';
import { useScreenOrientation, getAdaptiveScale } from '../utils/orientation';

interface GameHudProps {
  player: Snake | null;
  snakes: Snake[];
  loots: LootItem[];
  obstacles?: MapObstacle[];
  shields?: ShieldPowerup[];
  worldSize: number;
  leaderboard: Array<{ id?: string; rank: number; name: string; score: number; kills: number; isPlayer: boolean }>;
  killFeed: KillNotification[];
  gameMode?: GameMode;
  wave?: number;
  waveAnnouncement?: string | null;
  pelletRushTimer?: number;
  enemiesRemaining?: number;
  bossRaidInfo?: BossRaidInfo | null;
  bountyInfo?: BountyInfo | null;
  onTriggerEmote?: (emoteId: EmoteType) => void;
  onSteer: (angle: number) => void;
  onAim?: (angle: number, isAiming: boolean) => void;
  onFire: () => void;
  onAbility?: () => void;
  onBoostStart: () => void;
  onBoostEnd: () => void;
  onExitToLobby: () => void;
  onOpenLeaderboard?: () => void;
  onOpenMissions?: () => void;
  onOpenHudCustomizer?: () => void;
  selectedAvatarId?: string;
}

export const GameHud: React.FC<GameHudProps> = ({
  player,
  snakes,
  loots,
  obstacles = [],
  shields = [],
  worldSize,
  leaderboard,
  killFeed,
  gameMode = 'battle_royale',
  wave = 1,
  waveAnnouncement = null,
  pelletRushTimer = 90,
  enemiesRemaining = 0,
  bossRaidInfo = null,
  bountyInfo = null,
  selectedAvatarId,
  onTriggerEmote,
  onSteer,
  onAim,
  onFire,
  onAbility,
  onBoostStart,
  onBoostEnd,
  onExitToLobby,
  onOpenLeaderboard,
  onOpenMissions,
}) => {
  const [hudConfig, setHudConfig] = useState<HudLayoutConfig>(loadHudLayout);
  const [showHudCustomizer, setShowHudCustomizer] = useState(false);
  const [muted, setMuted] = React.useState(getSoundMuted());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fpsInfo = useFpsDetector();

  const screenDim = useScreenOrientation();
  const adaptiveScale = getAdaptiveScale({
    width: screenDim.width,
    height: screenDim.height,
    isPortrait: screenDim.isPortrait,
    isShortScreen: screenDim.isShortScreen,
  });

  const [showLeaderboard, setShowLeaderboard] = useState(() => {
    if (typeof window !== 'undefined') {
      const isPort = window.innerHeight > window.innerWidth;
      return !isPort && window.innerWidth >= 820;
    }
    return false;
  });

  useEffect(() => {
    if (screenDim.isPortrait) {
      setShowLeaderboard(false);
    }
  }, [screenDim.isPortrait]);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setSoundMuted(next);
    setMuted(next);
  };

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
        setIsFullscreen(true);
      } else {
        document.exitFullscreen?.().catch(() => {});
        setIsFullscreen(false);
      }
    } catch {
      // ignore
    }
  };

  const currentWeaponCfg = player?.weapon ? WEAPONS[player.weapon] : null;

  // Single unified effective scales (no double scaling anywhere!)
  const effJoystickScale = hudConfig.joystick.scale * adaptiveScale;
  const effFireScale = hudConfig.firePad.scale * adaptiveScale;
  const effBoostScale = hudConfig.boostBtn.scale * adaptiveScale;
  const effAbilityScale = (hudConfig.abilityBtn?.scale ?? 1.0) * adaptiveScale;
  const effMinimapScale = hudConfig.minimap.scale * (screenDim.isPortrait ? 0.85 : 1.0) * adaptiveScale;
  const effWeaponScale = Math.max(0.75, Math.min(1.25, hudConfig.weaponGauge.scale * adaptiveScale));

  // Dynamic gap for bottom-right controls so scaling up never causes collisions
  const rightControlsGap = Math.max(10, Math.round(14 * Math.max(effAbilityScale, effBoostScale, effFireScale)));

  // Fixed joystick diameter for positioning Taunts safely above it
  const fixedJoystickFootprint = Math.round(104 * Math.max(0.6, Math.min(1.5, effJoystickScale)));

  return (
    <div
      id="game-hud-overlay"
      className="fixed inset-0 pointer-events-none overflow-hidden select-none z-20"
    >
      {/* ============================================================== */}
      {/* FLOATING JOYSTICK (Un-transformed viewport root — 1:1 touch)   */}
      {/* ============================================================== */}
      {hudConfig.isFloatingJoystick && hudConfig.joystick.visible && (
        <VirtualJoystick
          onMove={onSteer}
          isFloating
          scale={effJoystickScale}
          opacity={hudConfig.joystick.opacity}
        />
      )}

      {/* ============================================================== */}
      {/* TOP SAFE-AREA 3-ZONE GRID (Zero Collisions Across All Widths)  */}
      {/* ============================================================== */}
      <div
        className="absolute inset-x-0 top-0 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 pointer-events-none z-30"
        style={{
          paddingTop: 'max(6px, env(safe-area-inset-top, 6px))',
          paddingLeft: 'max(8px, env(safe-area-inset-left, 8px))',
          paddingRight: 'max(8px, env(safe-area-inset-right, 8px))',
        }}
      >
        {/* ZONE 1: TOP-LEFT — Vital Stats, Toolbar, Kill Feed & Weapon Gauge */}
        <div id="hud-anchor-top-left" className="flex flex-col items-start gap-1.5 min-w-0">
          {/* Vital Stats Strip */}
          {hudConfig.statsBar.visible && (
            <div
              className="ob-hud-plate p-1 sm:p-1.5 flex items-center gap-1.5 pointer-events-auto flex-wrap max-w-[min(420px,58vw)]"
              style={{ opacity: hudConfig.statsBar.opacity }}
            >
              <SnakeAvatar
                avatarId={selectedAvatarId || player?.archetype || 'angel'}
                size={24}
                showBadge={false}
                showGlow={false}
                rounded="xl"
              />

              <div className="px-2 py-0.5 rounded-md bg-[#141921] border border-[#28313E] flex items-center gap-1.5">
                <span className="font-num text-[10px] font-bold text-[#98A3B3] uppercase">SCR</span>
                <span className="font-num text-xs font-bold text-[#F5A623]">
                  {player?.score || 0}
                </span>
              </div>

              <div className="px-2 py-0.5 rounded-md bg-[#141921] border border-[#28313E] flex items-center gap-1">
                <Swords className="w-3 h-3 text-[#E5484D] shrink-0" />
                <span className="font-num text-xs font-bold text-[#F1F3F5]">
                  {player?.kills || 0}
                </span>
              </div>

              {screenDim.isLandscape && screenDim.width >= 700 && (
                <div className="px-2 py-0.5 rounded-md bg-[#141921] border border-[#28313E] flex items-center gap-1">
                  <span className="font-num text-[10px] text-[#98A3B3]">LEN</span>
                  <span className="font-num text-xs font-bold text-[#F1F3F5]">
                    {player ? Math.floor(player.length) : 0}
                  </span>
                </div>
              )}

              {player?.shieldHp && player.shieldHp > 0 ? (
                <div className="px-2 py-0.5 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/50 flex items-center gap-1 text-[#38BDF8]">
                  <Shield className="w-3 h-3 shrink-0" />
                  <span className="font-num text-xs font-bold">{Math.round(player.shieldHp)}</span>
                  {player.shieldTimer !== undefined && (
                    <span className="font-num text-[10px] opacity-80">
                      {Math.ceil(player.shieldTimer)}s
                    </span>
                  )}
                </div>
              ) : null}

              <div
                id="hud-fps-detector"
                className="px-1.5 py-0.5 rounded-md bg-[#141921] border border-[#28313E] flex items-center gap-1"
                title={`FPS: ${fpsInfo.currentFps} (${fpsInfo.label})`}
              >
                <Activity
                  className={`w-3 h-3 shrink-0 ${
                    fpsInfo.currentFps >= 55
                      ? 'text-[#22C55E]'
                      : fpsInfo.currentFps >= 30
                      ? 'text-[#F5A623]'
                      : 'text-[#E5484D]'
                  }`}
                />
                <span className="font-num text-[11px] font-bold text-[#98A3B3]">
                  {fpsInfo.currentFps}
                </span>
              </div>
            </div>
          )}

          {/* Utility Toolbar */}
          <div className="ob-hud-plate p-1 flex items-center gap-1 pointer-events-auto">
            <button
              id="btn-hud-sound"
              type="button"
              onClick={toggleSound}
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              title={muted ? 'Unmute' : 'Mute'}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-[#141921] hover:bg-[#1B222C] border border-[#28313E] flex items-center justify-center transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-[#E5484D]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#F1F3F5]" />
              )}
            </button>

            {onOpenMissions && (
              <button
                id="btn-hud-missions"
                type="button"
                onClick={onOpenMissions}
                aria-label="Daily Missions"
                title="Daily Missions"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-[#141921] hover:bg-[#1B222C] border border-[#28313E] flex items-center justify-center text-[#F5A623] transition-colors cursor-pointer"
              >
                <Target className="w-3.5 h-3.5" />
              </button>
            )}

            {onOpenLeaderboard && (
              <button
                id="btn-hud-leaderboard"
                type="button"
                onClick={onOpenLeaderboard}
                aria-label="Leaderboard"
                title="Leaderboard"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-[#141921] hover:bg-[#1B222C] border border-[#28313E] flex items-center justify-center text-[#F5A623] transition-colors cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              id="btn-hud-customize"
              type="button"
              onClick={() => setShowHudCustomizer(true)}
              aria-label="Customize Controls"
              title="Customize HUD Layout"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-[#141921] hover:bg-[#1B222C] border border-[#28313E] flex items-center justify-center text-[#98A3B3] hover:text-white transition-colors cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>

            <button
              id="btn-hud-fullscreen"
              type="button"
              onClick={toggleFullscreen}
              aria-label="Toggle Fullscreen"
              title="Fullscreen"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-[#141921] hover:bg-[#1B222C] border border-[#28313E] hidden xs:flex items-center justify-center text-[#98A3B3] hover:text-white transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize className="w-3.5 h-3.5 text-[#F5A623]" />
              ) : (
                <Maximize className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              id="btn-hud-exit"
              type="button"
              onClick={onExitToLobby}
              aria-label="Return to Lobby"
              title="Exit to Lobby"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-[#211316] hover:bg-[#E5484D]/30 border border-[#E5484D]/45 flex items-center justify-center text-[#FCA5A5] transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quiet Kill Feed */}
          {killFeed.length > 0 && (
            <div id="kill-feed" className="flex flex-col gap-1 max-w-[220px] sm:max-w-[260px]">
              {killFeed.slice(0, screenDim.isShortScreen ? 1 : 2).map((kf) => (
                <div
                  key={kf.id}
                  className="ob-hud-plate px-2 py-0.5 text-[10px] font-body text-[#98A3B3] flex items-center gap-1.5 min-w-0"
                >
                  <span className="font-semibold text-[#F1F3F5] truncate max-w-[76px]">{kf.killer}</span>
                  <span className="font-num text-[9px] font-bold uppercase text-[#E5484D] shrink-0">
                    {kf.weapon === 'grenade' ? 'BLAST' : 'KO'}
                  </span>
                  <span className="truncate max-w-[76px]">{kf.victim}</span>
                </div>
              ))}
            </div>
          )}

          {/* Compact Docked Weapon Gauge — flows cleanly below top-left bar, zero vertical collision */}
          {currentWeaponCfg && player && hudConfig.weaponGauge.visible && (
            <div
              id="hud-anchor-mid-left-weapon"
              className="ob-hud-plate pointer-events-auto flex items-center gap-2 border-[#F5A623]/50"
              style={{
                padding: `${Math.round(6 * effWeaponScale)}px ${Math.round(10 * effWeaponScale)}px`,
                opacity: hudConfig.weaponGauge.opacity,
              }}
            >
              <div
                className="rounded-lg bg-[#141921] border border-[#333F50] flex items-center justify-center shrink-0"
                style={{
                  width: Math.round(34 * effWeaponScale),
                  height: Math.round(34 * effWeaponScale),
                }}
              >
                <WeaponArtwork weapon={player.weapon!} size={Math.round(24 * effWeaponScale)} />
              </div>

              <div className="flex flex-col min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <span
                    className="font-num font-bold text-[#F1F3F5] leading-none"
                    style={{ fontSize: Math.round(15 * effWeaponScale) }}
                  >
                    {player.ammo}
                  </span>
                  <span
                    className="font-num text-[#98A3B3] leading-none"
                    style={{ fontSize: Math.round(10 * effWeaponScale) }}
                  >
                    /{currentWeaponCfg.ammo}
                  </span>
                </div>

                {/* Horizontal Segmented Ammo Pips */}
                <div className="flex items-center gap-0.5 mt-1">
                  {Array.from({ length: Math.min(currentWeaponCfg.ammo, 6) }).map((_, idx) => {
                    const threshold = (idx + 1) * (currentWeaponCfg.ammo / Math.min(currentWeaponCfg.ammo, 6));
                    const filled = player.ammo >= threshold;
                    return (
                      <div
                        key={idx}
                        className="h-1.5 rounded-[2px] transition-colors"
                        style={{
                          width: Math.round(10 * effWeaponScale),
                          backgroundColor: filled ? '#F5A623' : '#28313E',
                        }}
                      />
                    );
                  })}
                </div>

                <span
                  className="font-display font-bold uppercase tracking-wider text-[#98A3B3] mt-0.5 leading-none truncate"
                  style={{ fontSize: Math.max(9, Math.round(10 * effWeaponScale)) }}
                >
                  {currentWeaponCfg.name}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* ZONE 2: TOP-CENTER — Mode Badge, Boss Bar, Bounty Compass, Announcements */}
        <div
          id="hud-anchor-top-center"
          className="flex flex-col items-center gap-1.5 min-w-0 max-w-full px-1"
        >
          {gameMode !== 'battle_royale' && (
            <div className="ob-hud-plate px-2.5 py-1 flex items-center gap-2 max-w-full border-[#3B4758]">
              <ModeEmblem mode={gameMode} size={18} />
              {gameMode === 'horde' && (
                <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#F1F3F5] truncate">
                  WAVE {wave} <span className="font-num text-[#F5A623] ml-1">· {enemiesRemaining} LEFT</span>
                </span>
              )}
              {gameMode === 'boss_raid' && (
                <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#F1F3F5] truncate">
                  BOSS RAID <span className="font-num text-[#F5A623] ml-1">P{bossRaidInfo?.phase || 1}/3</span>
                </span>
              )}
              {gameMode === 'bounty_hunt' && (
                <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#F1F3F5] truncate">
                  BOUNTY HUNT <span className="font-num text-[#F5A623] ml-1">3.5×</span>
                </span>
              )}
              {gameMode === 'pellet_rush' && (
                <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#F1F3F5] truncate">
                  PELLET RUSH <span className="font-num text-[#F5A623] ml-1">{Math.ceil(pelletRushTimer)}s</span>
                </span>
              )}
              {gameMode === 'instant_death' && (
                <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#FCA5A5] truncate">
                  HARDCORE 1-HIT
                </span>
              )}
            </div>
          )}

          {/* Boss Raid Health Bar */}
          {bossRaidInfo && (
            <div className="w-full max-w-sm ob-hud-plate p-2 border-[#E5484D]/55 pointer-events-auto flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={GAME_ART.bossHydra}
                    alt="Mecha-Hydra Boss"
                    className="w-6 h-6 rounded-md border border-[#E5484D]/70 object-cover shrink-0"
                  />
                  <span className="font-display text-xs sm:text-sm font-extrabold uppercase text-[#F1F3F5] truncate">
                    {bossRaidInfo.name}
                  </span>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-[#1B222C] border border-[#F5A623]/40 font-num text-[10px] font-bold text-[#F5A623] shrink-0">
                  P{bossRaidInfo.phase}/3 {bossRaidInfo.isEnraged ? 'OVERDRIVE' : ''}
                </span>
              </div>

              {bossRaidInfo.shieldHp > 0 && (
                <div className="w-full h-1.5 rounded-full bg-[#090C10] border border-[#28313E] overflow-hidden">
                  <div
                    className="h-full bg-[#38BDF8]"
                    style={{ width: `${Math.min(100, (bossRaidInfo.shieldHp / bossRaidInfo.maxShieldHp) * 100)}%` }}
                  />
                </div>
              )}

              <div className="w-full h-2.5 rounded-full bg-[#090C10] border border-[#28313E] overflow-hidden">
                <div
                  className="h-full bg-[#E5484D] transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.max(0, (bossRaidInfo.hp / bossRaidInfo.maxHp) * 100))}%` }}
                />
              </div>

              <div className="flex items-center justify-between font-num text-[10px] text-[#98A3B3]">
                <span>HP {Math.max(0, bossRaidInfo.hp)}/{bossRaidInfo.maxHp}</span>
                <span>CORES {bossRaidInfo.coresRemaining}/{bossRaidInfo.totalCores}</span>
              </div>

              {bossRaidInfo.telegraph && (
                <div className="text-center font-display text-xs font-bold uppercase text-[#FCA5A5] bg-[#211316] border border-[#E5484D]/50 rounded-md py-0.5 px-2 truncate">
                  {bossRaidInfo.telegraph}
                </div>
              )}
            </div>
          )}

          {/* Bounty Radar Beacon */}
          {bountyInfo && (
            <div className="max-w-full pointer-events-auto">
              {bountyInfo.isPlayer ? (
                <div className="ob-hud-plate px-3 py-1.5 border-[#F5A623] flex items-center gap-2 max-w-full">
                  <img
                    src={GAME_ART.bountyHvt}
                    alt="Most Wanted"
                    className="w-5 h-5 rounded-full border border-[#F5A623] object-cover shrink-0"
                  />
                  <span className="font-display text-xs font-extrabold uppercase text-[#F5A623] truncate">
                    MOST WANTED · SURVIVE {bountyInfo.survivalTimer || 20}s
                  </span>
                  <span className="font-num text-[10px] font-bold text-[#F1F3F5] bg-[#1B222C] px-1.5 py-0.5 rounded shrink-0">
                    +$350
                  </span>
                </div>
              ) : (
                <div className="ob-hud-plate px-2.5 py-1 border-[#F5A623]/50 flex items-center gap-1.5 max-w-full">
                  <img
                    src={GAME_ART.bountyHvt}
                    alt="Target"
                    className="w-5 h-5 rounded-full border border-[#E5484D] object-cover shrink-0"
                  />
                  <Navigation
                    className="w-3.5 h-3.5 text-[#F5A623] shrink-0 transition-transform duration-100"
                    style={{ transform: `rotate(${bountyInfo.angleToTarget + Math.PI / 2}rad)` }}
                  />
                  <span className="font-display text-xs font-bold text-[#F1F3F5] truncate max-w-[90px]">
                    {bountyInfo.targetName}
                  </span>
                  <span className="font-num text-[11px] font-bold text-[#98A3B3] shrink-0">
                    {bountyInfo.distance}m
                  </span>
                  <span className="font-num text-[11px] font-bold text-[#F5A623] shrink-0">
                    ${bountyInfo.bountyValue}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Wave / Event Announcement */}
          {waveAnnouncement && (
            <div className="ob-hud-plate px-4 py-1.5 border-[#F5A623] text-center max-w-full">
              <span className="font-display text-sm sm:text-base font-extrabold uppercase tracking-widest text-[#F5A623]">
                {waveAnnouncement}
              </span>
            </div>
          )}
        </div>

        {/* ZONE 3: TOP-RIGHT — Collapsible Ranks & Scale-Accurate Radar */}
        <div id="hud-anchor-top-right" className="flex flex-col items-end gap-1.5 shrink-0">
          {hudConfig.leaderboard.visible && (
            <div
              id="arena-leaderboard"
              className="w-32 sm:w-44 ob-hud-plate p-1.5 pointer-events-auto"
              style={{ opacity: hudConfig.leaderboard.opacity }}
            >
              <button
                type="button"
                onClick={() => setShowLeaderboard((prev) => !prev)}
                className="w-full flex items-center justify-between text-left gap-1 cursor-pointer"
              >
                <span className="font-display text-[11px] font-extrabold uppercase tracking-wider text-[#F5A623] flex items-center gap-1 truncate">
                  <Trophy className="w-3 h-3 shrink-0" />
                  <span>{screenDim.isPortrait && !showLeaderboard ? 'RANKS' : 'TOP SNAKES'}</span>
                </span>
                <span className="text-[#98A3B3] shrink-0">
                  {showLeaderboard ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </span>
              </button>

              {showLeaderboard && (
                <div className="space-y-0.5 mt-1.5 border-t border-[#28313E] pt-1">
                  {leaderboard.slice(0, 4).map((entry, idx) => (
                    <div
                      key={entry.id || `${entry.name}-${entry.rank || idx}-${entry.isPlayer ? 'player' : 'bot'}`}
                      className={`flex items-center justify-between text-[10px] px-1.5 py-0.5 rounded ${
                        entry.isPlayer
                          ? 'bg-[#F5A623]/15 text-[#F5A623] font-bold border border-[#F5A623]/35'
                          : 'text-[#D1D7E0]'
                      }`}
                    >
                      <span className="truncate flex items-center gap-1 min-w-0">
                        <span className="font-num text-[#667385] w-3 shrink-0">{entry.rank}.</span>
                        <span className="truncate">{entry.name}</span>
                      </span>
                      <span className="font-num font-bold ml-1.5 shrink-0">{entry.score}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {hudConfig.minimap.visible && (
            <div id="hud-minimap-container" className="pointer-events-auto">
              <Minimap
                worldSize={worldSize}
                player={player}
                snakes={snakes}
                loots={loots}
                obstacles={obstacles}
                shields={shields}
                scale={effMinimapScale}
                opacity={hudConfig.minimap.opacity}
              />
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* BOTTOM-LEFT: Fixed Joystick + Single Non-Overlapping EmoteBar  */}
      {/* ============================================================== */}
      <div
        id="hud-anchor-bottom-left"
        className="absolute bottom-0 left-0 flex flex-col items-start gap-2.5 pointer-events-none z-30"
        style={{
          paddingBottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
          paddingLeft: 'max(10px, env(safe-area-inset-left, 10px))',
        }}
      >
        {onTriggerEmote && (
          <EmoteBar onTriggerEmote={onTriggerEmote} disabled={!player || player.isDead} />
        )}

        {!hudConfig.isFloatingJoystick && hudConfig.joystick.visible && (
          <div className="pointer-events-auto" style={{ minHeight: fixedJoystickFootprint }}>
            <VirtualJoystick
              onMove={onSteer}
              isFloating={false}
              scale={effJoystickScale}
              opacity={hudConfig.joystick.opacity}
            />
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* BOTTOM-RIGHT: Scale-Aware Ability + Boost + Aim Pad Cluster    */}
      {/* ============================================================== */}
      <div
        id="hud-anchor-bottom-right"
        className="absolute bottom-0 right-0 flex items-end pointer-events-none z-30"
        style={{
          gap: rightControlsGap,
          paddingBottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
          paddingRight: 'max(10px, env(safe-area-inset-right, 10px))',
        }}
      >
        {hudConfig.abilityBtn?.visible !== false && (
          <AbilityButton
            player={player}
            onTrigger={onAbility || (() => {})}
            scale={effAbilityScale}
            opacity={hudConfig.abilityBtn?.opacity ?? 0.95}
          />
        )}

        <FireControl
          weapon={player?.weapon || null}
          ammo={player?.ammo || 0}
          targetLocked={!!player?.targetLockedSnakeId}
          onAim={onAim || (() => {})}
          onFire={onFire}
          onBoostStart={onBoostStart}
          onBoostEnd={onBoostEnd}
          padScale={effFireScale}
          padOpacity={hudConfig.firePad.opacity}
          boostScale={effBoostScale}
          boostOpacity={hudConfig.boostBtn.opacity}
        />
      </div>

      {/* HUD Layout Customizer Modal */}
      {showHudCustomizer && (
        <HudCustomizerModal
          layout={hudConfig}
          onSave={(newLayout) => setHudConfig(newLayout)}
          onClose={() => setShowHudCustomizer(false)}
        />
      )}
    </div>
  );
};
