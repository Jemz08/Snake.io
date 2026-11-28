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
  Navigation,
  Menu,
  X,
} from 'lucide-react';
import { getSoundMuted, setSoundMuted, playRetroButtonClick } from '../utils/audio';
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
  const [showQuickMenu, setShowQuickMenu] = useState(false);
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

  const effJoystickScale = hudConfig.joystick.scale * adaptiveScale;
  const effFireScale = hudConfig.firePad.scale * adaptiveScale;
  const effBoostScale = hudConfig.boostBtn.scale * adaptiveScale;
  const effAbilityScale = (hudConfig.abilityBtn?.scale ?? 1.0) * adaptiveScale;
  const effMinimapScale = hudConfig.minimap.scale * (screenDim.isPortrait ? 0.84 : 1.0) * adaptiveScale;
  const effWeaponScale = Math.max(0.75, Math.min(1.2, hudConfig.weaponGauge.scale * adaptiveScale));

  const rightControlsGap = Math.max(12, Math.round(14 * Math.max(effAbilityScale, effBoostScale, effFireScale)));
  const fixedJoystickFootprint = Math.round(104 * Math.max(0.6, Math.min(1.5, effJoystickScale)));

  const bossHpScale = bossRaidInfo
    ? Math.max(0, Math.min(1, bossRaidInfo.hp / Math.max(1, bossRaidInfo.maxHp)))
    : 0;
  const bossShieldScale =
    bossRaidInfo && bossRaidInfo.maxShieldHp > 0
      ? Math.max(0, Math.min(1, bossRaidInfo.shieldHp / bossRaidInfo.maxShieldHp))
      : 0;

  return (
    <div
      id="game-hud-overlay"
      className="fixed inset-0 pointer-events-none overflow-hidden select-none z-20"
    >
      {/* Floating Joystick Root — 1:1 un-transformed touch */}
      {hudConfig.isFloatingJoystick && hudConfig.joystick.visible && (
        <VirtualJoystick
          onMove={onSteer}
          isFloating
          scale={effJoystickScale}
          opacity={hudConfig.joystick.opacity}
        />
      )}

      {/* ============================================================== */}
      {/* TOP SAFE-AREA 3-ZONE GRID — Frameless telemetry, max open view */}
      {/* ============================================================== */}
      <div
        className="absolute inset-x-0 top-0 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 pointer-events-none z-30"
        style={{
          paddingTop: 'max(8px, env(safe-area-inset-top, 8px))',
          paddingLeft: 'max(10px, env(safe-area-inset-left, 10px))',
          paddingRight: 'max(10px, env(safe-area-inset-right, 10px))',
        }}
      >
        {/* ZONE 1: TOP-LEFT — Compact Menu Trigger + Single-Strip Telemetry + Quiet Kill Feed */}
        <div id="hud-anchor-top-left" className="flex flex-col items-start gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {/* Single Corner Pause / Utility Trigger (Replaces 6 Permanent Combat Icons) */}
            <button
              id="btn-hud-menu"
              type="button"
              onClick={() => {
                playRetroButtonClick();
                setShowQuickMenu((prev) => !prev);
              }}
              aria-label={showQuickMenu ? 'Close menu' : 'Open match menu'}
              aria-expanded={showQuickMenu}
              title="Match menu"
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                showQuickMenu
                  ? 'bg-[#19202B] border-[rgba(232,163,42,0.5)] text-[#EEF2F7]'
                  : 'ob-hud-plate text-[#99A4B3] hover:text-[#EEF2F7]'
              }`}
            >
              {showQuickMenu ? (
                <X className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>

            {/* Single Frameless Vital Telemetry Strip — Zero Nested Boxes */}
            {hudConfig.statsBar.visible && (
              <div
                className="ob-hud-plate h-9 px-2.5 flex items-center gap-2.5"
                style={{ opacity: hudConfig.statsBar.opacity }}
              >
                <SnakeAvatar
                  avatarId={selectedAvatarId || (player?.archetype === 'blackhole' ? 'void' : player?.archetype) || 'angel'}
                  size={22}
                  showBorder={false}
                  rounded="md"
                />

                <div className="flex items-baseline gap-1.5">
                  <span className="text-[11px] text-[#6B7687] hidden xs:inline">Score</span>
                  <span className="font-num text-sm font-medium text-[#EEF2F7]">
                    {(player?.score || 0).toLocaleString()}
                  </span>
                </div>

                <span className="h-3.5 w-px bg-[rgba(232,238,246,0.10)]" />

                <div className="flex items-center gap-1">
                  <Swords className="w-3.5 h-3.5 text-[#E04F54] shrink-0" strokeWidth={1.75} />
                  <span className="font-num text-sm font-medium text-[#EEF2F7]">
                    {player?.kills || 0}
                  </span>
                </div>

                {screenDim.isLandscape && screenDim.width >= 720 && (
                  <>
                    <span className="h-3.5 w-px bg-[rgba(232,238,246,0.10)]" />
                    <div className="flex items-baseline gap-1">
                      <span className="text-[11px] text-[#6B7687]">Len</span>
                      <span className="font-num text-xs font-medium text-[#99A4B3]">
                        {player ? Math.floor(player.length) : 0}
                      </span>
                    </div>
                  </>
                )}

                {player?.shieldHp && player.shieldHp > 0 ? (
                  <>
                    <span className="h-3.5 w-px bg-[rgba(232,238,246,0.10)]" />
                    <div className="flex items-center gap-1 text-[#4DA6E8]">
                      <Shield className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                      <span className="font-num text-xs font-medium">{Math.round(player.shieldHp)}</span>
                      {player.shieldTimer !== undefined && (
                        <span className="font-num text-[11px] opacity-75">
                          {Math.ceil(player.shieldTimer)}s
                        </span>
                      )}
                    </div>
                  </>
                ) : null}

                <span className="h-3.5 w-px bg-[rgba(232,238,246,0.10)] hidden sm:block" />

                <span
                  id="hud-fps-detector"
                  className={`hidden sm:inline font-num text-[11px] ${
                    fpsInfo.currentFps >= 55
                      ? 'text-[#6B7687]'
                      : fpsInfo.currentFps >= 30
                      ? 'text-[#E8A32A]'
                      : 'text-[#E04F54]'
                  }`}
                  title={`FPS: ${fpsInfo.currentFps} (${fpsInfo.label})`}
                >
                  {fpsInfo.currentFps} fps
                </span>
              </div>
            )}
          </div>

          {/* Expandable Match Quick-Menu Popover */}
          {showQuickMenu && (
            <div className="pointer-events-auto ob-panel-solid p-1.5 w-48 flex flex-col gap-0.5 ui-modal-dialog">
              <button
                id="btn-hud-sound"
                type="button"
                onClick={toggleSound}
                className="h-8 px-2.5 rounded-md hover:bg-[#19202B] flex items-center gap-2.5 text-xs text-[#EEF2F7] transition-colors cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-[#E04F54] shrink-0" strokeWidth={1.75} />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                )}
                <span>{muted ? 'Unmute sound' : 'Mute sound'}</span>
              </button>

              <button
                id="btn-hud-customize"
                type="button"
                onClick={() => {
                  setShowQuickMenu(false);
                  setShowHudCustomizer(true);
                }}
                className="h-8 px-2.5 rounded-md hover:bg-[#19202B] flex items-center gap-2.5 text-xs text-[#EEF2F7] transition-colors cursor-pointer"
              >
                <Sliders className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                <span>Controls layout</span>
              </button>

              {onOpenMissions && (
                <button
                  id="btn-hud-missions"
                  type="button"
                  onClick={() => {
                    setShowQuickMenu(false);
                    onOpenMissions();
                  }}
                  className="h-8 px-2.5 rounded-md hover:bg-[#19202B] flex items-center gap-2.5 text-xs text-[#EEF2F7] transition-colors cursor-pointer"
                >
                  <Target className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                  <span>Daily contracts</span>
                </button>
              )}

              {onOpenLeaderboard && (
                <button
                  id="btn-hud-leaderboard"
                  type="button"
                  onClick={() => {
                    setShowQuickMenu(false);
                    onOpenLeaderboard();
                  }}
                  className="h-8 px-2.5 rounded-md hover:bg-[#19202B] flex items-center gap-2.5 text-xs text-[#EEF2F7] transition-colors cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                  <span>Rankings</span>
                </button>
              )}

              <button
                id="btn-hud-fullscreen"
                type="button"
                onClick={toggleFullscreen}
                className="h-8 px-2.5 rounded-md hover:bg-[#19202B] flex items-center gap-2.5 text-xs text-[#EEF2F7] transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                ) : (
                  <Maximize className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                )}
                <span>{isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}</span>
              </button>

              <div className="my-1 h-px bg-[rgba(232,238,246,0.08)]" />

              <button
                id="btn-hud-exit"
                type="button"
                onClick={onExitToLobby}
                className="h-8 px-2.5 rounded-md hover:bg-[rgba(224,79,84,0.16)] flex items-center gap-2.5 text-xs text-[#F4A3A6] transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>Leave match</span>
              </button>
            </div>
          )}

          {/* Subtle Frameless Kill Feed */}
          {killFeed.length > 0 && (
            <div id="kill-feed" className="flex flex-col gap-1 max-w-[230px] pt-0.5">
              {killFeed.slice(0, screenDim.isShortScreen ? 1 : 2).map((kf) => (
                <div
                  key={kf.id}
                  className="px-2 py-0.5 rounded bg-[#0A0D12]/65 text-[11px] text-[#99A4B3] flex items-center gap-1.5 min-w-0"
                >
                  <span className="font-medium text-[#EEF2F7] truncate max-w-[80px]">{kf.killer}</span>
                  <span className="font-num text-[10px] text-[#E04F54] shrink-0">
                    {kf.weapon === 'grenade' ? 'blast' : 'ko'}
                  </span>
                  <span className="truncate max-w-[80px]">{kf.victim}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ZONE 2: TOP-CENTER — Mode Context, Boss Bar, Bounty Compass, Event Banner */}
        <div
          id="hud-anchor-top-center"
          className="flex flex-col items-center gap-1.5 min-w-0 max-w-full px-1"
        >
          {gameMode !== 'battle_royale' && (
            <div className="ob-hud-plate h-8 px-3 flex items-center gap-2 max-w-full">
              <ModeEmblem mode={gameMode} size={16} />
              {gameMode === 'horde' && (
                <span className="text-xs font-medium text-[#EEF2F7] truncate">
                  Wave {wave} <span className="font-num text-[#E8A32A] ml-1">{enemiesRemaining} left</span>
                </span>
              )}
              {gameMode === 'boss_raid' && (
                <span className="text-xs font-medium text-[#EEF2F7] truncate">
                  Boss Raid <span className="font-num text-[#E8A32A] ml-1">Phase {bossRaidInfo?.phase || 1}/3</span>
                </span>
              )}
              {gameMode === 'bounty_hunt' && (
                <span className="text-xs font-medium text-[#EEF2F7] truncate">
                  Bounty Hunt <span className="font-num text-[#E8A32A] ml-1">3.5x</span>
                </span>
              )}
              {gameMode === 'pellet_rush' && (
                <span className="text-xs font-medium text-[#EEF2F7] truncate">
                  Pellet Rush <span className="font-num text-[#E8A32A] ml-1">{Math.ceil(pelletRushTimer)}s</span>
                </span>
              )}
              {gameMode === 'instant_death' && (
                <span className="text-xs font-medium text-[#F4A3A6] truncate">
                  Hardcore 1-Hit
                </span>
              )}
            </div>
          )}

          {/* Boss Raid Health Telemetry */}
          {bossRaidInfo && (
            <div className="w-full max-w-sm ob-hud-plate p-2.5 border-[rgba(224,79,84,0.42)] pointer-events-auto flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={GAME_ART.bossHydra}
                    alt="Mecha-Hydra Boss"
                    className="w-5 h-5 rounded object-cover shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-medium text-[#EEF2F7] truncate">
                    {bossRaidInfo.name}
                  </span>
                </div>
                <span className="font-num text-[11px] text-[#E8A32A] shrink-0">
                  P{bossRaidInfo.phase}/3{bossRaidInfo.isEnraged ? ' · Overdrive' : ''}
                </span>
              </div>

              {bossRaidInfo.shieldHp > 0 && (
                <div className="w-full h-1 rounded-full bg-[#0A0D12] overflow-hidden">
                  <div
                    className="h-full w-full bg-[#4DA6E8] origin-left transition-transform duration-150"
                    style={{ transform: `scaleX(${bossShieldScale})` }}
                  />
                </div>
              )}

              <div className="w-full h-2 rounded-full bg-[#0A0D12] overflow-hidden">
                <div
                  className="h-full w-full bg-[#E04F54] origin-left transition-transform duration-150"
                  style={{ transform: `scaleX(${bossHpScale})` }}
                />
              </div>

              <div className="flex items-center justify-between font-num text-[11px] text-[#99A4B3]">
                <span>{Math.max(0, bossRaidInfo.hp).toLocaleString()} / {bossRaidInfo.maxHp.toLocaleString()} HP</span>
                <span>Cores {bossRaidInfo.coresRemaining}/{bossRaidInfo.totalCores}</span>
              </div>

              {bossRaidInfo.telegraph && (
                <div className="text-center text-xs font-medium text-[#F4A3A6] bg-[rgba(224,79,84,0.14)] rounded py-0.5 px-2 truncate">
                  {bossRaidInfo.telegraph.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F!]/gu, '').trim()}
                </div>
              )}
            </div>
          )}

          {/* Bounty Compass Beacon */}
          {bountyInfo && (
            <div className="max-w-full pointer-events-auto">
              {bountyInfo.isPlayer ? (
                <div className="ob-hud-plate px-3 py-1.5 border-[rgba(232,163,42,0.5)] flex items-center gap-2 max-w-full">
                  <img
                    src={GAME_ART.bountyHvt}
                    alt="Most Wanted"
                    className="w-4 h-4 rounded-full object-cover shrink-0"
                  />
                  <span className="text-xs font-medium text-[#E8A32A] truncate">
                    Most wanted · survive {bountyInfo.survivalTimer || 20}s
                  </span>
                  <span className="font-num text-xs text-[#EEF2F7] shrink-0">+$350</span>
                </div>
              ) : (
                <div className="ob-hud-plate px-2.5 py-1 flex items-center gap-2 max-w-full">
                  <Navigation
                    className="w-3.5 h-3.5 text-[#E8A32A] shrink-0 transition-transform duration-100"
                    strokeWidth={1.75}
                    style={{ transform: `rotate(${bountyInfo.angleToTarget + Math.PI / 2}rad)` }}
                  />
                  <span className="text-xs font-medium text-[#EEF2F7] truncate max-w-[96px]">
                    {bountyInfo.targetName}
                  </span>
                  <span className="font-num text-xs text-[#99A4B3] shrink-0">
                    {bountyInfo.distance}m
                  </span>
                  <span className="font-num text-xs text-[#E8A32A] shrink-0">
                    ${bountyInfo.bountyValue}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Event Banner */}
          {waveAnnouncement && (
            <div className="ob-hud-plate px-4 py-1.5 border-[rgba(232,163,42,0.5)] text-center max-w-full">
              <span className="text-xs sm:text-sm font-medium text-[#E8A32A]">
                {waveAnnouncement.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F!]/gu, '').trim()}
              </span>
            </div>
          )}
        </div>

        {/* ZONE 3: TOP-RIGHT — Frameless Collapsible Ranks & Radar Scope */}
        <div id="hud-anchor-top-right" className="flex flex-col items-end gap-1.5 shrink-0">
          {hudConfig.leaderboard.visible && (
            <div
              id="arena-leaderboard"
              className="w-32 sm:w-44 rounded-lg bg-[#0A0D12]/72 border border-[rgba(232,238,246,0.08)] px-2.5 py-1.5 pointer-events-auto backdrop-blur-sm"
              style={{ opacity: hudConfig.leaderboard.opacity }}
            >
              <button
                type="button"
                onClick={() => setShowLeaderboard((prev) => !prev)}
                className="w-full flex items-center justify-between text-left gap-1 cursor-pointer"
              >
                <span className="text-xs font-medium text-[#99A4B3] flex items-center gap-1.5 truncate">
                  <Trophy className="w-3 h-3 shrink-0" strokeWidth={1.75} />
                  <span>{screenDim.isPortrait && !showLeaderboard ? 'Ranks' : 'Top snakes'}</span>
                </span>
                <span className="text-[#6B7687] shrink-0">
                  {showLeaderboard ? (
                    <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.75} />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
                  )}
                </span>
              </button>

              {showLeaderboard && (
                <div className="space-y-0.5 mt-1.5 pt-1.5 border-t border-[rgba(232,238,246,0.08)]">
                  {leaderboard.slice(0, 4).map((entry, idx) => (
                    <div
                      key={entry.id || `${entry.name}-${entry.rank || idx}-${entry.isPlayer ? 'player' : 'bot'}`}
                      className={`flex items-center justify-between text-[11px] px-1 py-0.5 rounded ${
                        entry.isPlayer
                          ? 'bg-[rgba(232,163,42,0.14)] text-[#E8A32A] font-medium'
                          : 'text-[#99A4B3]'
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5 min-w-0">
                        <span className="font-num text-[#6B7687] w-3 shrink-0">{entry.rank}</span>
                        <span className={`truncate ${entry.isPlayer ? 'text-[#EEF2F7]' : ''}`}>
                          {entry.name}
                        </span>
                      </span>
                      <span className="font-num ml-1.5 shrink-0">{entry.score}</span>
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
      {/* BOTTOM-LEFT: Emote Trigger + Fixed Movement Joystick           */}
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
      {/* BOTTOM-RIGHT: Weapon Readout + Ability + Boost + Aim Pad       */}
      {/* ============================================================== */}
      <div
        id="hud-anchor-bottom-right"
        className="absolute bottom-0 right-0 flex flex-col items-end gap-2 pointer-events-none z-30"
        style={{
          paddingBottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
          paddingRight: 'max(10px, env(safe-area-inset-right, 10px))',
        }}
      >
        {/* Slim Combat-Sightline Weapon & Ammo Strip right above Aim Controls */}
        {currentWeaponCfg && player && hudConfig.weaponGauge.visible && (
          <div
            id="hud-anchor-mid-left-weapon"
            className="ob-hud-plate pointer-events-auto flex items-center gap-2.5 border-[rgba(232,163,42,0.34)]"
            style={{
              padding: `${Math.round(5 * effWeaponScale)}px ${Math.round(10 * effWeaponScale)}px`,
              opacity: hudConfig.weaponGauge.opacity,
            }}
          >
            <WeaponArtwork weapon={player.weapon!} size={Math.round(20 * effWeaponScale)} />
            <span
              className="font-medium text-[#EEF2F7] leading-none"
              style={{ fontSize: Math.max(11, Math.round(12 * effWeaponScale)) }}
            >
              {currentWeaponCfg.name}
            </span>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: Math.min(currentWeaponCfg.ammo, 6) }).map((_, idx) => {
                const threshold = (idx + 1) * (currentWeaponCfg.ammo / Math.min(currentWeaponCfg.ammo, 6));
                const filled = player.ammo >= threshold;
                return (
                  <div
                    key={idx}
                    className="h-1.5 rounded-[1px]"
                    style={{
                      width: Math.round(7 * effWeaponScale),
                      backgroundColor: filled ? '#E8A32A' : 'rgba(232, 238, 246, 0.14)',
                    }}
                  />
                );
              })}
            </div>
            <span
              className="font-num font-medium text-[#E8A32A] leading-none"
              style={{ fontSize: Math.max(11, Math.round(12 * effWeaponScale)) }}
            >
              {player.ammo}/{currentWeaponCfg.ammo}
            </span>
          </div>
        )}

        <div className="flex items-end" style={{ gap: rightControlsGap }}>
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
