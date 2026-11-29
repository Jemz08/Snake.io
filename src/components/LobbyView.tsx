import React, { useState, useEffect } from 'react';
import { PlayerProfile, SnakeArchetype } from '../types';
import { SKINS, getSkinById, RARITY_CONFIG } from '../utils/skins';
import { getSnakeAbilityConfig } from '../game/abilities/abilityConfig';
import { ARENA_THEME_LIST, getArenaTheme } from '../game/arena/arenaThemes';
import { SnakePreviewCanvas } from './SnakePreviewCanvas';
import { SnakeAvatar } from './SnakeAvatar';
import { DynamicCyberBackground } from './DynamicCyberBackground';
import { TrailsModal } from './TrailsModal';
import { BattlePassModal } from './BattlePassModal';
import { BattlePassTracker } from './BattlePassTracker';
import { MasteryModal } from './MasteryModal';
import { TauntsModal } from './TauntsModal';
import { ModeEmblem, SkillIcon } from './ui/OrdnancePrimitives';
import { evaluateMasteryBadges } from '../utils/progression';
import { GAME_MODES, BOT_DIFFICULTIES } from '../utils/gameModes';
import {
  Play,
  ShoppingBag,
  Trophy,
  Coins,
  Volume2,
  VolumeX,
  Target,
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Lock,
  Sparkles,
  Settings as SettingsIcon,
  Music,
  Smartphone,
  Award,
  Monitor,
  MessageSquare,
  Sliders,
  Package,
  X,
} from 'lucide-react';
import {
  getSoundMuted,
  setSoundMuted,
  startLobbyMusic,
  stopLobbyMusic,
  toggleLobbyMusic,
  isLobbyMusicPlaying,
  subscribeMusicState,
  playRetroButtonClick,
} from '../utils/audio';
import { getGameSettings } from '../utils/settings';

interface LobbyViewProps {
  profile: PlayerProfile;
  onUpdateProfile: (profile: Partial<PlayerProfile>) => void;
  onStartGame: () => void;
  onOpenShop: (tab?: 'skins' | 'death-effects' | 'taunts') => void;
  onOpenCrate?: () => void;
  onOpenLeaderboard: () => void;
  onOpenMissions: () => void;
  onOpenExport?: () => void;
  onOpenHudCustomizer?: () => void;
  onOpenSettings?: (tab?: 'performance' | 'audio' | 'profile' | 'mechanics') => void;
}

const ARCHETYPES: Array<{
  id: SnakeArchetype;
  avatarId: string;
  label: string;
  premierSkinId: string;
}> = [
  { id: 'angel', avatarId: 'angel', label: 'Angel', premierSkinId: 'angel-seraph' },
  { id: 'devil', avatarId: 'devil', label: 'Devil', premierSkinId: 'devil-infernal' },
  { id: 'blackhole', avatarId: 'void', label: 'Void', premierSkinId: 'blackhole-void' },
  { id: 'robot', avatarId: 'robot', label: 'Robot', premierSkinId: 'robot-titan' },
  { id: 'dragon', avatarId: 'dragon', label: 'Dragon', premierSkinId: 'dragon-wyrm' },
  { id: 'cyber', avatarId: 'cyber', label: 'Cyber', premierSkinId: 'cyber-viper' },
  { id: 'phoenix', avatarId: 'phoenix', label: 'Phoenix', premierSkinId: 'phoenix-prime' },
  { id: 'frost', avatarId: 'frost', label: 'Frost', premierSkinId: 'frost-wyrm' },
  { id: 'venom', avatarId: 'venom', label: 'Venom', premierSkinId: 'venom-viper' },
  { id: 'storm', avatarId: 'storm', label: 'Storm', premierSkinId: 'storm-breaker' },
  { id: 'phantom', avatarId: 'phantom', label: 'Phantom', premierSkinId: 'phantom-wraith' },
  { id: 'vampire', avatarId: 'vampire', label: 'Vampire', premierSkinId: 'vampire-nosferatu' },
  { id: 'chrono', avatarId: 'chrono', label: 'Chrono', premierSkinId: 'chrono-paradox' },
  { id: 'ninja', avatarId: 'ninja', label: 'Ninja', premierSkinId: 'ninja-shadow' },
  { id: 'crystal', avatarId: 'crystal', label: 'Crystal', premierSkinId: 'crystal-diamond' },
  { id: 'alien', avatarId: 'alien', label: 'Alien', premierSkinId: 'alien-xeno' },
];

const SHORT_MODE_NAMES: Record<string, string> = {
  battle_royale: 'Battle Royale',
  boss_raid: 'Boss Raid',
  bounty_hunt: 'Bounty Hunt',
  horde: 'Horde Waves',
  instant_death: 'Hardcore 1-Hit',
  pellet_rush: 'Pellet Rush',
};

export const LobbyView: React.FC<LobbyViewProps> = ({
  profile,
  onUpdateProfile,
  onStartGame,
  onOpenShop,
  onOpenCrate,
  onOpenLeaderboard,
  onOpenMissions,
  onOpenHudCustomizer,
  onOpenSettings,
}) => {
  const [playerName, setPlayerName] = useState(profile.name);
  const [inspectingSkinId, setInspectingSkinId] = useState<string>(profile.selectedSkinId);
  const [showSkillDetail, setShowSkillDetail] = useState(false);
  const [muted, setMuted] = useState(getSoundMuted());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTrailsModal, setShowTrailsModal] = useState(false);
  const [showBattlePassModal, setShowBattlePassModal] = useState(false);
  const [showMasteryModal, setShowMasteryModal] = useState(false);
  const [showTauntsModal, setShowTauntsModal] = useState(false);
  const [showModeDrawer, setShowModeDrawer] = useState(false);

  const [isLandscapeMode, setIsLandscapeMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 820 || (window.innerWidth > window.innerHeight && window.innerWidth >= 640);
    }
    return false;
  });

  const selectedMode = profile.selectedGameMode || 'battle_royale';
  const selectedArenaTheme = profile.selectedArenaTheme || 'mystic_forest';
  const activeArenaTheme = getArenaTheme(selectedArenaTheme);
  const selectedDifficulty = profile.botDifficulty || 'tactical';
  const selectedBotCount = profile.botCount || 24;
  const masteredCount = evaluateMasteryBadges(profile).filter((b) => b.unlocked).length;
  const activeModeDef = GAME_MODES.find((m) => m.id === selectedMode) || GAME_MODES[0];

  useEffect(() => {
    setInspectingSkinId(profile.selectedSkinId);
  }, [profile.selectedSkinId]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.slice(0, 16);
    setPlayerName(val);
    onUpdateProfile({ name: val });
  };

  const inspectingSkin = getSkinById(inspectingSkinId);
  const isSkinUnlocked = profile.unlockedSkinIds.includes(inspectingSkin.id);
  const isSkinEquipped = profile.selectedSkinId === inspectingSkin.id;

  const currentArchetypeSkins = SKINS.filter((s) => s.archetype === inspectingSkin.archetype);
  const currentSkinIndex = currentArchetypeSkins.findIndex((s) => s.id === inspectingSkin.id);

  const handlePrevSkin = () => {
    if (currentArchetypeSkins.length === 0) return;
    playRetroButtonClick();
    const prevIdx = (currentSkinIndex - 1 + currentArchetypeSkins.length) % currentArchetypeSkins.length;
    setInspectingSkinId(currentArchetypeSkins[prevIdx].id);
  };

  const handleNextSkin = () => {
    if (currentArchetypeSkins.length === 0) return;
    playRetroButtonClick();
    const nextIdx = (currentSkinIndex + 1) % currentArchetypeSkins.length;
    setInspectingSkinId(currentArchetypeSkins[nextIdx].id);
  };

  const handleSelectArchetype = (arch: (typeof ARCHETYPES)[0]) => {
    playRetroButtonClick();
    const archeSkins = SKINS.filter((s) => s.archetype === arch.id);
    if (archeSkins.length === 0) return;
    const unlockedArcheSkin = archeSkins.find((s) => profile.unlockedSkinIds.includes(s.id));
    if (unlockedArcheSkin) {
      setInspectingSkinId(unlockedArcheSkin.id);
      return;
    }
    const target = archeSkins.find((s) => s.id === arch.premierSkinId) || archeSkins[0];
    setInspectingSkinId(target.id);
  };

  const [bgmPlaying, setBgmPlaying] = useState<boolean>(() => isLobbyMusicPlaying());

  useEffect(() => {
    const unsub = subscribeMusicState((playing) => {
      setBgmPlaying(playing);
    });
    const settings = getGameSettings();
    if (!settings.soundMuted && !settings.musicMuted) {
      startLobbyMusic();
    }
    return unsub;
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setSoundMuted(next);
    setMuted(next);
    if (!next) playRetroButtonClick();
  };

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
      } else {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  const currentAbility = getSnakeAbilityConfig(inspectingSkin.archetype);
  const currentRarity = inspectingSkin.rarity || 'common';
  const rarityConfig = RARITY_CONFIG[currentRarity];

  const canvasWidth = isLandscapeMode ? 520 : 360;
  const canvasHeight = isLandscapeMode ? 200 : 144;

  return (
    <div
      id="lobby-view-container"
      className="relative w-full h-[100dvh] bg-[#0A0D12] text-[#EEF2F7] flex flex-col overflow-hidden select-none"
      style={{
        paddingTop: 'max(8px, env(safe-area-inset-top, 8px))',
        paddingBottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
        paddingLeft: 'max(12px, env(safe-area-inset-left, 12px))',
        paddingRight: 'max(12px, env(safe-area-inset-right, 12px))',
      }}
    >
      {/* Full-bleed Arena Hangar Stage Backdrop */}
      <DynamicCyberBackground archetype={inspectingSkin.archetype} />

      {/* ================================================================== */}
      {/* TOP PERIMETER BAR — Frameless scrim, quiet chrome, inline callsign */}
      {/* ================================================================== */}
      <header
        id="lobby-header-anchor"
        className="relative z-20 w-full max-w-6xl mx-auto h-12 flex items-center justify-between gap-3 shrink-0"
      >
        {/* Left: Wordmark + Inline Pilot Callsign */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-0.5 h-4 bg-[#E8A32A] rounded-full" aria-hidden="true" />
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[#EEF2F7] leading-none">
              Snake<span className="text-[#E8A32A]">.io</span>
            </h1>
          </div>

          <span className="h-4 w-px bg-[rgba(232,238,246,0.10)] hidden xs:block shrink-0" />

          {/* Compact Pilot Portrait + Direct Editable Callsign (No Form Card) */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                playRetroButtonClick();
                onOpenSettings?.('profile');
              }}
              className="shrink-0 rounded-md hover:opacity-90 transition-opacity cursor-pointer"
              title="Change pilot portrait"
              aria-label="Change pilot portrait"
            >
              <SnakeAvatar
                avatarId={profile.selectedAvatarId || 'angel'}
                size={32}
                showBorder
                rounded="md"
              />
            </button>

            <div className="flex flex-col min-w-0 flex-1">
              <input
                id="input-player-name"
                type="text"
                value={playerName}
                onChange={handleNameChange}
                placeholder="Callsign"
                aria-label="Pilot callsign"
                autoCapitalize="none"
                autoCorrect="off"
                className="w-full min-w-[48px] max-w-[100px] xs:max-w-[132px] sm:max-w-[152px] bg-transparent border-b border-transparent hover:border-[rgba(232,238,246,0.16)] focus:border-[#E8A32A] text-sm font-medium text-[#EEF2F7] outline-none transition-colors leading-tight truncate"
              />
              <span className="font-num text-[11px] text-[#6B7687] leading-tight hidden sm:block">
                Best {profile.highScore.toLocaleString()} · {profile.maxKills} KO
              </span>
            </div>
          </div>
        </div>

        {/* Right: Cash Readout + Quiet Neutral Utility Icons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="lobby-coins-display"
            type="button"
            onClick={() => {
              playRetroButtonClick();
              onOpenShop('skins');
            }}
            className="h-9 px-2.5 sm:px-3 rounded-lg bg-[#11161E]/88 border border-[rgba(232,238,246,0.10)] hover:border-[rgba(232,163,42,0.45)] flex items-center gap-1.5 font-num text-xs sm:text-sm font-medium text-[#E8A32A] transition-colors cursor-pointer shrink-0"
            title="Open Armory"
          >
            <Coins className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>${profile.coins.toLocaleString()}</span>
          </button>

          <button
            id="btn-toggle-sound"
            type="button"
            onClick={toggleSound}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
            className={`ob-btn-icon ${muted ? 'text-[#E04F54] border-[rgba(224,79,84,0.35)]' : ''}`}
          >
            {muted ? (
              <VolumeX className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Volume2 className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>

          <button
            id="btn-toggle-bgm"
            type="button"
            onClick={() => {
              playRetroButtonClick();
              toggleLobbyMusic();
            }}
            aria-label={bgmPlaying ? 'Pause music' : 'Play music'}
            title={bgmPlaying ? 'Pause music' : 'Play music'}
            className={`ob-btn-icon hidden sm:inline-flex ${bgmPlaying ? 'text-[#EEF2F7] border-[rgba(232,238,246,0.22)]' : ''}`}
          >
            <Music className="w-4 h-4" strokeWidth={1.75} />
          </button>

          {onOpenHudCustomizer && (
            <button
              id="btn-lobby-hud-layout"
              type="button"
              onClick={() => {
                playRetroButtonClick();
                onOpenHudCustomizer();
              }}
              aria-label="Controls layout"
              title="Controls layout"
              className="ob-btn-icon"
            >
              <Sliders className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}

          {onOpenSettings && (
            <button
              id="btn-lobby-settings"
              type="button"
              onClick={() => {
                playRetroButtonClick();
                onOpenSettings();
              }}
              aria-label="Settings"
              title="Settings"
              className="ob-btn-icon"
            >
              <SettingsIcon className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}

          <button
            id="btn-lobby-fullscreen"
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="ob-btn-icon hidden md:inline-flex"
          >
            {isFullscreen ? (
              <Minimize className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Maximize className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>

          <button
            id="btn-lobby-orientation-toggle"
            type="button"
            onClick={() => {
              playRetroButtonClick();
              const next = !isLandscapeMode;
              setIsLandscapeMode(next);
              try {
                if (screen.orientation && 'lock' in screen.orientation) {
                  (screen.orientation as any).lock(next ? 'landscape' : 'portrait').catch(() => {});
                }
              } catch {
                // ignore
              }
            }}
            aria-label={isLandscapeMode ? 'Switch to compact layout' : 'Switch to wide layout'}
            title={isLandscapeMode ? 'Compact layout' : 'Wide layout'}
            className="ob-btn-icon hidden sm:inline-flex"
          >
            {isLandscapeMode ? (
              <Monitor className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Smartphone className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </header>

      {/* ================================================================== */}
      {/* OPEN HANGAR CENTERPIECE STAGE — The 3D Serpent Commands the Screen */}
      {/* ================================================================== */}
      <main className="relative z-10 flex-1 min-h-0 w-full max-w-6xl mx-auto flex flex-col justify-between gap-2 py-1 overflow-y-auto ob-scroll scrollbar-none">
        {/* Top Stage Row: Serpent Identity + Quiet Secondary Locker Links */}
        <div className="flex flex-wrap items-start justify-between gap-2 shrink-0 pt-1">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#EEF2F7] leading-tight truncate">
                {inspectingSkin.name}
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#99A4B3]">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: rarityConfig.color }}
                />
                {rarityConfig.label}
              </span>
              <span className="font-num text-xs text-[#6B7687]">
                {currentSkinIndex + 1}/{currentArchetypeSkins.length}
              </span>
            </div>

            {/* Concise 1-line Signature Ability Readout — Open typography, zero nested inset cards */}
            <p className="text-xs sm:text-sm text-[#99A4B3] mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 leading-snug">
              <span className="inline-flex items-center gap-1.5">
                <SkillIcon iconKey={currentAbility.iconKey} size={14} color={currentAbility.themeColor} />
                <span className="text-[#EEF2F7] font-medium">{currentAbility.activeName}</span>
                <span className="font-num text-xs text-[#6B7687]">({currentAbility.params.cooldown}s)</span>
              </span>
              <span className="text-[#6B7687]/60 hidden xs:inline">·</span>
              <span className="text-[#99A4B3]">{currentAbility.role}</span>
            </p>
          </div>

          {/* Quiet Locker Utility Strip (Trails / Mastery / Taunts — 1 tap, low visual noise) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              id="btn-lobby-trails"
              onClick={() => {
                playRetroButtonClick();
                setShowTrailsModal(true);
              }}
              className="ob-btn ob-btn-ghost h-8 px-2.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
              <span>Trails</span>
            </button>

            <button
              type="button"
              id="btn-lobby-mastery"
              onClick={() => {
                playRetroButtonClick();
                setShowMasteryModal(true);
              }}
              className="ob-btn ob-btn-ghost h-8 px-2.5 text-xs"
            >
              <Award className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
              <span>Mastery</span>
              <span className="font-num text-[11px] text-[#6B7687]">{masteredCount}/6</span>
            </button>

            <button
              type="button"
              id="btn-lobby-taunts"
              onClick={() => {
                playRetroButtonClick();
                setShowTauntsModal(true);
              }}
              className="ob-btn ob-btn-ghost h-8 px-2.5 text-xs"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
              <span>Taunts</span>
            </button>
          </div>
        </div>

        {/* Centerpiece Live 3D Serpent Stage — Frameless, Hero Scale */}
        <div className="relative flex-1 min-h-[144px] flex flex-col items-center justify-center">
          <div className="relative w-full max-w-2xl flex items-center justify-center">
            <button
              id="btn-prev-skin"
              type="button"
              onClick={handlePrevSkin}
              aria-label="Previous variant"
              title="Previous variant"
              className="absolute left-0 sm:left-2 z-20 ob-btn-icon"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
            </button>

            <div className="relative w-full px-10 sm:px-14">
              <SnakePreviewCanvas
                skin={inspectingSkin}
                width={canvasWidth}
                height={canvasHeight}
                frameless
              />

              {!isSkinUnlocked && (
                <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                  <div className="px-3.5 py-2 rounded-lg bg-[#0A0D12]/88 border border-[rgba(232,238,246,0.14)] flex items-center gap-2 text-xs text-[#EEF2F7]">
                    <Lock className="w-3.5 h-3.5 text-[#E8A32A] shrink-0" strokeWidth={1.75} />
                    <span>
                      {inspectingSkin.crateExclusive
                        ? 'Supply crate drop'
                        : `Locked · $${inspectingSkin.price.toLocaleString()}`}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              id="btn-next-skin"
              type="button"
              onClick={handleNextSkin}
              aria-label="Next variant"
              title="Next variant"
              className="absolute right-0 sm:right-2 z-20 ob-btn-icon"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Inline Stage Controls: Equip/Unlock + Signature Skill Brief */}
          <div className="flex flex-col items-center gap-1.5 mt-1">
            <div className="flex items-center justify-center gap-2">
              {isSkinEquipped ? (
                <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[rgba(56,183,120,0.12)] border border-[rgba(56,183,120,0.34)] text-xs font-medium text-[#38B778]">
                  <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Equipped
                </span>
              ) : isSkinUnlocked ? (
                <button
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    onUpdateProfile({ selectedSkinId: inspectingSkin.id });
                  }}
                  className="ob-btn ob-btn-secondary h-8 px-3 text-xs border-[rgba(232,163,42,0.42)] text-[#EEF2F7]"
                >
                  Equip skin
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    if (inspectingSkin.crateExclusive && onOpenCrate) {
                      onOpenCrate();
                    } else {
                      onOpenShop('skins');
                    }
                  }}
                  className="ob-btn ob-btn-secondary h-8 px-3 text-xs"
                >
                  <Lock className="w-3.5 h-3.5 text-[#E8A32A]" strokeWidth={1.75} />
                  <span>
                    {inspectingSkin.crateExclusive
                      ? 'Open crate'
                      : `Unlock $${inspectingSkin.price.toLocaleString()}`}
                  </span>
                </button>
              )}

              <button
                type="button"
                id="btn-toggle-skill-brief"
                onClick={() => {
                  playRetroButtonClick();
                  setShowSkillDetail((prev) => !prev);
                }}
                aria-expanded={showSkillDetail}
                className={`ob-btn ob-btn-ghost h-8 px-2.5 text-xs gap-1.5 ${
                  showSkillDetail ? 'bg-[#19202B] border-[rgba(232,163,42,0.42)] text-[#EEF2F7]' : ''
                }`}
                title="View signature ability and counterplay"
              >
                <SkillIcon iconKey={currentAbility.iconKey} size={14} color={currentAbility.themeColor} />
                <span className="text-[#EEF2F7]">{currentAbility.activeName}</span>
                <span className="font-num text-[11px] text-[#6B7687]">{currentAbility.params.cooldown}s</span>
              </button>
            </div>

            {showSkillDetail && (
              <div className="max-w-lg px-3 py-2 rounded-lg bg-[#0E1219]/92 border border-[rgba(232,238,246,0.12)] text-center text-xs leading-snug ui-feedback-pill">
                <span className="text-[#EEF2F7] font-medium">{currentAbility.activeShortDesc}</span>
                <span className="text-[#6B7687] block mt-0.5">
                  Counterplay: {currentAbility.counterplay}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Perimeter Stack: 16-Class 3D Head Strip + Season Strip + Command Dock */}
        <div className="flex flex-col gap-2 shrink-0">
          {/* 16-Class Horizontal Selector (Real 3D Head Portraits, Signature 2px Gold Notch) */}
          <div className="flex items-center gap-1.5 ob-scroll-x snap-x snap-mandatory py-0.5">
            {ARCHETYPES.map((arch) => {
              const isActive = inspectingSkin.archetype === arch.id;
              const archSkins = SKINS.filter((s) => s.archetype === arch.id);
              const hasUnlocked = archSkins.some((s) => profile.unlockedSkinIds.includes(s.id));

              return (
                <button
                  key={arch.id}
                  id={`btn-archetype-${arch.id}`}
                  type="button"
                  onClick={() => handleSelectArchetype(arch)}
                  className={`relative shrink-0 snap-start w-16 py-1.5 px-1 rounded-lg border flex flex-col items-center gap-1 transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#19202B] border-[rgba(232,163,42,0.5)] text-[#EEF2F7]'
                      : 'bg-[#11161E]/72 border-[rgba(232,238,246,0.07)] text-[#99A4B3] hover:border-[rgba(232,238,246,0.18)] hover:text-[#EEF2F7]'
                  }`}
                  title={`${arch.label} class${hasUnlocked ? '' : ' (Locked)'}`}
                >
                  <SnakeAvatar
                    avatarId={arch.avatarId}
                    size={28}
                    showBorder={false}
                    rounded="md"
                    className={!hasUnlocked ? 'opacity-55' : ''}
                  />
                  <span className="text-[11px] font-medium truncate max-w-full leading-none">
                    {arch.label}
                  </span>
                  {!hasUnlocked && (
                    <Lock className="w-2.5 h-2.5 text-[#6B7687] absolute top-1 right-1" strokeWidth={1.75} />
                  )}
                  {isActive && (
                    <span
                      className="absolute bottom-0 inset-x-3 h-0.5 bg-[#E8A32A] rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Single-Row Season Pass Strip */}
          <BattlePassTracker
            profile={profile}
            onUpdateProfile={onUpdateProfile}
            onOpenPass={() => {
              playRetroButtonClick();
              setShowBattlePassModal(true);
            }}
          />

          {/* Bottom Command Rail: Mode Switcher + Core Navigation + Signature Chamfered Play CTA */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-0.5">
            {/* Left Cluster: Mode Switcher + 4 Core Game Screens */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 min-w-0 flex-1">
              {/* Active Mode Selector Trigger */}
              <button
                id="btn-lobby-mode-selector"
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  setShowModeDrawer(true);
                }}
                className="h-12 px-3 rounded-lg bg-[#11161E] border border-[rgba(232,238,246,0.12)] hover:border-[rgba(232,238,246,0.24)] flex items-center gap-2.5 text-left transition-colors cursor-pointer min-w-0 sm:min-w-[196px] sm:max-w-[240px]"
              >
                <ModeEmblem mode={selectedMode} size={24} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-[#EEF2F7] truncate leading-tight">
                    {SHORT_MODE_NAMES[selectedMode] || activeModeDef.name}
                  </div>
                  <div className="font-num text-[11px] text-[#6B7687] truncate leading-tight mt-0.5">
                    {selectedMode === 'horde' || selectedMode === 'boss_raid'
                      ? `${activeArenaTheme.name} · ${activeModeDef.multiplierText}`
                      : `${activeArenaTheme.name} · ${BOT_DIFFICULTIES[selectedDifficulty].name} · ${selectedBotCount}`}
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-[#6B7687] shrink-0" strokeWidth={1.75} />
              </button>

              {/* Quiet Game Navigation Strip — 4-col balanced row on mobile, inline on desktop */}
              <div className="grid grid-cols-4 sm:flex sm:items-center gap-1.5 shrink-0">
                <button
                  id="btn-quick-shop"
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    onOpenShop('skins');
                  }}
                  className="ob-btn ob-btn-secondary !h-11 sm:!h-12 !px-2 lg:!px-3.5 flex-col sm:flex-row !gap-0.5 sm:!gap-2 text-[11px] lg:text-sm"
                  title="Armory"
                >
                  <ShoppingBag className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                  <span className="sm:hidden lg:inline">Armory</span>
                </button>

                <button
                  id="btn-quick-crate"
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    onOpenCrate?.();
                  }}
                  className="ob-btn ob-btn-secondary !h-11 sm:!h-12 !px-2 lg:!px-3.5 flex-col sm:flex-row !gap-0.5 sm:!gap-2 text-[11px] lg:text-sm"
                  title="Supply Crates"
                >
                  <Package className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                  <span className="sm:hidden lg:inline">Crates</span>
                </button>

                <button
                  id="btn-quick-missions"
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    onOpenMissions();
                  }}
                  className="ob-btn ob-btn-secondary !h-11 sm:!h-12 !px-2 lg:!px-3.5 flex-col sm:flex-row !gap-0.5 sm:!gap-2 text-[11px] lg:text-sm"
                  title="Daily Contracts"
                >
                  <Target className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                  <span className="sm:hidden lg:inline">Tasks</span>
                </button>

                <button
                  id="btn-quick-ranks"
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    onOpenLeaderboard();
                  }}
                  className="ob-btn ob-btn-secondary !h-11 sm:!h-12 !px-2 lg:!px-3.5 flex-col sm:flex-row !gap-0.5 sm:!gap-2 text-[11px] lg:text-sm"
                  title="Rankings"
                >
                  <Trophy className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                  <span className="sm:hidden lg:inline">Ranks</span>
                </button>
              </div>
            </div>

            {/* Right: Signature 45° Chamfered Forged-Gold Play CTA */}
            <button
              id="btn-start-game"
              type="button"
              onClick={() => {
                playRetroButtonClick();
                stopLobbyMusic(0.3);
                onStartGame();
              }}
              className="ob-btn ob-btn-primary chamfer-md !h-12 !px-8 text-base font-semibold shrink-0 sm:min-w-[168px]"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Play</span>
            </button>
          </div>
        </div>
      </main>

      {/* ================================================================== */}
      {/* ARENA MODE, BIOME & MATCH OPTIONS DRAWER                           */}
      {/* ================================================================== */}
      {showModeDrawer && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#06080C]/80 backdrop-blur-sm p-3 ui-modal-backdrop"
          onClick={() => setShowModeDrawer(false)}
        >
          <div
            className="w-full max-w-xl ob-panel-solid overflow-hidden ui-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 h-14 border-b border-[rgba(232,238,246,0.08)] bg-[#0E1219]">
              <div className="flex items-center gap-3">
                <span className="w-0.5 h-5 bg-[#E8A32A] rounded-full" />
                <h2 className="text-base font-semibold text-[#EEF2F7]">Arena mode &amp; biome</h2>
                <span className="font-num text-xs text-[#E8A32A]">{activeModeDef.multiplierText}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  setShowModeDrawer(false);
                }}
                aria-label="Close mode selector"
                className="ob-btn-icon"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 max-h-[78dvh] ob-scroll">
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
                {GAME_MODES.map((mode) => {
                  const isSelected = selectedMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        playRetroButtonClick();
                        onUpdateProfile({ selectedGameMode: mode.id });
                      }}
                      className={`relative p-3 rounded-lg border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#19202B] border-[rgba(232,163,42,0.5)] text-[#EEF2F7]'
                          : 'bg-[#11161E] border-[rgba(232,238,246,0.08)] text-[#99A4B3] hover:border-[rgba(232,238,246,0.18)] hover:text-[#EEF2F7]'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute left-0 top-2.5 bottom-2.5 w-0.5 bg-[#E8A32A] rounded-full" />
                      )}
                      <ModeEmblem mode={mode.id} size={28} className="mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-[#EEF2F7] truncate">
                            {SHORT_MODE_NAMES[mode.id] || mode.name}
                          </span>
                          <span className="font-num text-[11px] text-[#99A4B3] shrink-0">
                            {mode.multiplierText.split(' ')[0]}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B7687] mt-0.5 leading-snug line-clamp-2">
                          {mode.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Arena Biome Theme Selector */}
              <div className="pt-3 border-t border-[rgba(232,238,246,0.08)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#99A4B3]">Arena environment</span>
                  <span className="text-xs text-[#E8A32A] font-medium">{activeArenaTheme.name}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ARENA_THEME_LIST.map((theme) => {
                    const isSelected = selectedArenaTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        id={`btn-theme-${theme.id}`}
                        type="button"
                        onClick={() => {
                          playRetroButtonClick();
                          onUpdateProfile({ selectedArenaTheme: theme.id });
                        }}
                        className={`relative p-2.5 rounded-lg border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#19202B] border-[rgba(232,163,42,0.5)] text-[#EEF2F7]'
                            : 'bg-[#11161E] border-[rgba(232,238,246,0.08)] text-[#99A4B3] hover:border-[rgba(232,238,246,0.18)] hover:text-[#EEF2F7]'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-md border border-white/10 shrink-0 flex items-center justify-center"
                          style={{ backgroundColor: theme.groundBase }}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: theme.crystalCore }}
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-xs font-medium text-[#EEF2F7] block truncate">
                            {theme.name}
                          </span>
                          <span className="text-[10px] text-[#6B7687] block truncate">
                            {theme.tagline.split(',')[0]}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedMode !== 'horde' && selectedMode !== 'boss_raid' && (
                <div className="pt-3 border-t border-[rgba(232,238,246,0.08)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#99A4B3]">AI difficulty</span>
                    <div className="flex items-center gap-1">
                      {Object.values(BOT_DIFFICULTIES).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            playRetroButtonClick();
                            onUpdateProfile({ botDifficulty: d.id });
                          }}
                          className={`h-8 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                            selectedDifficulty === d.id
                              ? 'bg-[#19202B] text-[#E8A32A] border-[rgba(232,163,42,0.48)]'
                              : 'bg-transparent text-[#99A4B3] border-[rgba(232,238,246,0.08)] hover:text-[#EEF2F7]'
                          }`}
                        >
                          {d.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#99A4B3]">Bots</span>
                    <div className="flex items-center gap-1">
                      {[12, 24, 36].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => {
                            playRetroButtonClick();
                            onUpdateProfile({ botCount: count });
                          }}
                          className={`h-8 px-2.5 rounded-md font-num text-xs font-medium border transition-colors cursor-pointer ${
                            selectedBotCount === count
                              ? 'bg-[#19202B] text-[#E8A32A] border-[rgba(232,163,42,0.48)]'
                              : 'bg-transparent text-[#99A4B3] border-[rgba(232,238,246,0.08)] hover:text-[#EEF2F7]'
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    setShowModeDrawer(false);
                  }}
                  className="ob-btn ob-btn-primary chamfer-sm h-9 px-5 text-sm"
                >
                  Confirm match
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lobby Modals */}
      {showTrailsModal && (
        <TrailsModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setShowTrailsModal(false)}
        />
      )}

      {showBattlePassModal && (
        <BattlePassModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setShowBattlePassModal(false)}
        />
      )}

      {showMasteryModal && (
        <MasteryModal
          profile={profile}
          onClose={() => setShowMasteryModal(false)}
        />
      )}

      {showTauntsModal && (
        <TauntsModal
          isOpen={showTauntsModal}
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setShowTauntsModal(false)}
        />
      )}
    </div>
  );
};
