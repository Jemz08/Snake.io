import React, { useState, useEffect } from 'react';
import { PlayerProfile, SnakeArchetype } from '../types';
import { SKINS, getSkinById, RARITY_CONFIG } from '../utils/skins';
import { WEAPONS } from '../utils/weapons';
import { getArchetypeAbility } from '../utils/archetypeAbilities';
import { SnakePreviewCanvas } from './SnakePreviewCanvas';
import { SnakeAvatar } from './SnakeAvatar';
import { DynamicCyberBackground } from './DynamicCyberBackground';
import { TrailsModal } from './TrailsModal';
import { BattlePassModal } from './BattlePassModal';
import { BattlePassTracker } from './BattlePassTracker';
import { MasteryModal } from './MasteryModal';
import { TauntsModal } from './TauntsModal';
import { ModeEmblem, WeaponArtwork } from './ui/OrdnancePrimitives';
import { GAME_ART } from '../utils/uiAssets';
import { evaluateMasteryBadges } from '../utils/progression';
import { getTrailById } from '../utils/trails';
import { getEmoteById } from '../utils/emotes';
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
  Crosshair,
  Pencil,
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
  { id: 'phantom', avatarId: 'void', label: 'Phantom', premierSkinId: 'phantom-wraith' },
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
  const [previewWeaponIndex, setPreviewWeaponIndex] = useState(2);
  const [muted, setMuted] = useState(getSoundMuted());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTrailsModal, setShowTrailsModal] = useState(false);
  const [showBattlePassModal, setShowBattlePassModal] = useState(false);
  const [showMasteryModal, setShowMasteryModal] = useState(false);
  const [showTauntsModal, setShowTauntsModal] = useState(false);

  const [isLandscapeMode, setIsLandscapeMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 820 || (window.innerWidth > window.innerHeight && window.innerWidth >= 640);
    }
    return false;
  });

  const selectedMode = profile.selectedGameMode || 'battle_royale';
  const selectedDifficulty = profile.botDifficulty || 'tactical';
  const selectedBotCount = profile.botCount || 24;
  const masteredCount = evaluateMasteryBadges(profile).filter((b) => b.unlocked).length;
  const activeTrail = getTrailById(profile.selectedTrailId || 'none');
  const activeEmote = getEmoteById(profile.selectedEmoteId || 'target');
  const activeModeDef = GAME_MODES.find((m) => m.id === selectedMode) || GAME_MODES[0];

  const previewWeapons: Array<'grenade' | 'pistol' | 'ar' | 'sniper'> = ['grenade', 'pistol', 'ar', 'sniper'];
  const activePreviewWeapon = previewWeapons[previewWeaponIndex];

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

  const currentAbility = getArchetypeAbility(inspectingSkin.archetype);
  const currentRarity = inspectingSkin.rarity || 'common';
  const rarityConfig = RARITY_CONFIG[currentRarity];

  const canvasHeight = isLandscapeMode ? 156 : 126;
  const canvasWidth = isLandscapeMode ? 420 : 340;

  /* ---------------------------------------------------------------- */
  /* SUB-SECTIONS — Strictly unified Ordnance Bay Chrome              */
  /* ---------------------------------------------------------------- */

  const renderCallsignBar = () => (
    <div className="w-full ob-panel px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
      <div className="flex items-center gap-2.5 flex-1 min-w-[170px]">
        <button
          type="button"
          onClick={() => {
            playRetroButtonClick();
            onOpenSettings?.('profile');
          }}
          className="relative group shrink-0 rounded-lg focus:outline-none cursor-pointer"
          title="Edit Pilot Portrait"
          aria-label="Edit Pilot Portrait"
        >
          <SnakeAvatar
            avatarId={profile.selectedAvatarId || 'angel'}
            size={38}
            showGlow={false}
            showBadge={false}
            rounded="xl"
            className="border border-[#3B4758]"
          />
          <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-md bg-[#F5A623] text-[#0B0F13] flex items-center justify-center border border-[#0B0F13]">
            <Pencil className="w-2.5 h-2.5" />
          </span>
        </button>

        <div className="flex flex-col flex-1 min-w-0">
          <label
            htmlFor="input-player-name"
            className="font-num text-[10px] font-bold uppercase tracking-wider text-[#98A3B3] leading-none"
          >
            CALLSIGN
          </label>
          <input
            id="input-player-name"
            type="text"
            value={playerName}
            onChange={handleNameChange}
            placeholder="Enter callsign"
            autoCapitalize="none"
            autoCorrect="off"
            className="w-full bg-transparent border-b border-[#28313E] focus:border-[#F5A623] py-0.5 font-display text-base font-bold text-[#F1F3F5] tracking-wide outline-none transition-colors min-w-0"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-auto">
        <div className="ob-panel-inset px-2.5 py-1.5 flex items-center gap-1.5">
          <Trophy className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
          <span className="text-[11px] font-medium text-[#98A3B3]">Best</span>
          <strong className="font-num text-xs font-bold text-[#F1F3F5]">
            {profile.highScore.toLocaleString()}
          </strong>
        </div>
        <div className="ob-panel-inset px-2.5 py-1.5 flex items-center gap-1.5">
          <Crosshair className="w-3.5 h-3.5 text-[#E5484D] shrink-0" />
          <span className="text-[11px] font-medium text-[#98A3B3] hidden xs:inline">Kills</span>
          <strong className="font-num text-xs font-bold text-[#F1F3F5]">
            {profile.maxKills}
          </strong>
        </div>
      </div>
    </div>
  );

  const renderCustomizationBar = () => (
    <div className="w-full grid grid-cols-3 gap-2 shrink-0">
      <button
        type="button"
        id="btn-lobby-trails"
        onClick={() => {
          playRetroButtonClick();
          setShowTrailsModal(true);
        }}
        className="ob-btn ob-btn-secondary !justify-between !px-2.5 sm:!px-3 !min-h-[40px] min-w-0"
        title="Tail Trails Locker"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
          <span className="text-xs sm:text-[13px] truncate">Trails</span>
        </span>
        <span className="font-num text-[10px] text-[#98A3B3] hidden sm:inline truncate max-w-[54px]">
          {activeTrail.name.split(' ')[0]}
        </span>
      </button>

      <button
        type="button"
        id="btn-lobby-mastery"
        onClick={() => {
          playRetroButtonClick();
          setShowMasteryModal(true);
        }}
        className="ob-btn ob-btn-secondary !justify-between !px-2.5 sm:!px-3 !min-h-[40px] min-w-0"
        title="Pilot Mastery Badges"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <Award className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
          <span className="text-xs sm:text-[13px] truncate">Mastery</span>
        </span>
        <span className="px-1.5 py-0.5 rounded bg-[#0B0F13] border border-[#28313E] font-num text-[10px] font-bold text-[#F5A623] shrink-0">
          {masteredCount}/6
        </span>
      </button>

      <button
        type="button"
        id="btn-lobby-taunts"
        onClick={() => {
          playRetroButtonClick();
          setShowTauntsModal(true);
        }}
        className="ob-btn ob-btn-secondary !justify-between !px-2.5 sm:!px-3 !min-h-[40px] min-w-0"
        title="Combat Taunts"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <MessageSquare className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
          <span className="text-xs sm:text-[13px] truncate">Taunts</span>
        </span>
        <span className="font-num text-[10px] text-[#98A3B3] hidden sm:inline truncate max-w-[52px]">
          {activeEmote.label.split(' ')[0]}
        </span>
      </button>
    </div>
  );

  const renderArchetypesCarousel = () => (
    <div className="w-full ob-panel p-3 shrink-0">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#98A3B3]">
          CHASSIS CLASS <span className="font-num text-[#667385]">({ARCHETYPES.length})</span>
        </span>
        <span className="font-num text-[11px] font-bold uppercase text-[#F1F3F5] flex items-center gap-1.5">
          <span>{inspectingSkin.archetype}</span>
          {!isSkinUnlocked && <Lock className="w-3 h-3 text-[#F5A623]" />}
        </span>
      </div>

      <div className="flex items-center gap-2 ob-scroll-x snap-x snap-mandatory py-0.5">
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
              className={`relative shrink-0 snap-start w-[74px] py-2 px-1.5 rounded-lg border flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#1B222C] border-[#F5A623] text-[#F1F3F5]'
                  : 'bg-[#0E1218] border-[#222A36] text-[#98A3B3] hover:border-[#3B4758] hover:text-[#F1F3F5]'
              }`}
              title={`${arch.label} chassis ${hasUnlocked ? '(Unlocked)' : '(Locked)'}`}
            >
              <SnakeAvatar
                avatarId={arch.avatarId}
                size={28}
                showGlow={false}
                showBadge={false}
                showBorder={false}
                rounded="xl"
              />
              <span className="font-display text-[11px] font-bold uppercase tracking-wide truncate max-w-full leading-none">
                {arch.label}
              </span>
              {!hasUnlocked && (
                <span className="absolute top-1 right-1 text-[#667385]">
                  <Lock className="w-2.5 h-2.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderSnakePreviewCard = () => (
    <div className="relative w-full ob-panel p-3 sm:p-4 flex flex-col gap-3 shrink-0">
      {/* Skin Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-wide uppercase text-[#F1F3F5] truncate leading-tight">
            {inspectingSkin.name}
          </h2>
          <p className="text-xs text-[#98A3B3] truncate">{inspectingSkin.description}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="px-2 py-0.5 rounded font-num text-[10px] font-bold uppercase border"
            style={{
              backgroundColor: `${rarityConfig.color}18`,
              color: rarityConfig.color,
              borderColor: `${rarityConfig.color}55`,
            }}
          >
            {rarityConfig.label}
          </span>
          <span className="px-2 py-0.5 rounded bg-[#0B0F13] border border-[#28313E] font-num text-[10px] font-bold uppercase text-[#98A3B3]">
            {currentSkinIndex + 1}/{currentArchetypeSkins.length}
          </span>
        </div>
      </div>

      {/* Live Snake Canvas Stage */}
      <div className="relative w-full flex items-center justify-center">
        <button
          id="btn-prev-skin"
          type="button"
          onClick={handlePrevSkin}
          aria-label="Previous skin"
          title="Previous skin"
          className="absolute left-2 z-30 ob-btn-icon !bg-[#0B0F13]/90"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="relative w-full">
          <SnakePreviewCanvas
            skin={inspectingSkin}
            weaponType={activePreviewWeapon}
            width={canvasWidth}
            height={canvasHeight}
          />

          {!isSkinUnlocked && (
            <div className="absolute inset-0 z-20 bg-[#0B0F13]/78 backdrop-blur-[2px] rounded-[10px] flex flex-col items-center justify-center pointer-events-none p-3 text-center select-none">
              <div className="w-9 h-9 rounded-lg bg-[#1B222C] border border-[#F5A623]/60 flex items-center justify-center text-[#F5A623] mb-1.5">
                <Lock className="w-4 h-4" />
              </div>
              <span className="font-display font-extrabold text-sm text-[#F1F3F5] uppercase tracking-wider">
                LOCKED CHASSIS
              </span>
              <span className="font-num text-[11px] text-[#F5A623] mt-0.5">
                {inspectingSkin.crateExclusive
                  ? 'SUPPLY CRATE DROP'
                  : `UNLOCK IN ARMORY — $${inspectingSkin.price.toLocaleString()}`}
              </span>
            </div>
          )}
        </div>

        <button
          id="btn-next-skin"
          type="button"
          onClick={handleNextSkin}
          aria-label="Next skin"
          title="Next skin"
          className="absolute right-2 z-30 ob-btn-icon !bg-[#0B0F13]/90"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Ownership Action & Weapon Preview Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isSkinEquipped ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-display text-xs font-extrabold uppercase tracking-wider">
              <Check className="w-3.5 h-3.5" />
              EQUIPPED
            </span>
          ) : isSkinUnlocked ? (
            <button
              type="button"
              onClick={() => {
                playRetroButtonClick();
                onUpdateProfile({ selectedSkinId: inspectingSkin.id });
              }}
              className="ob-btn ob-btn-primary !min-h-[36px] !px-3.5 text-xs"
            >
              EQUIP CHASSIS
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
              className="ob-btn ob-btn-secondary !min-h-[36px] !px-3 text-xs border-[#F5A623]/50 text-[#F5A623]"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {inspectingSkin.crateExclusive
                  ? 'OPEN CRATE'
                  : `UNLOCK $${inspectingSkin.price.toLocaleString()}`}
              </span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            playRetroButtonClick();
            setPreviewWeaponIndex((prev) => (prev + 1) % previewWeapons.length);
          }}
          className="ob-btn ob-btn-ghost !min-h-[36px] !px-2.5 text-xs gap-2"
          title="Cycle preview weapon"
        >
          <WeaponArtwork weapon={activePreviewWeapon} size={22} />
          <span className="font-num text-[11px] font-bold text-[#F1F3F5]">
            {WEAPONS[activePreviewWeapon].name}
          </span>
        </button>
      </div>

      {/* Active & Passive Ability Readout */}
      <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
        <div className="ob-panel-inset px-3 py-2 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-num text-[10px] font-bold uppercase text-[#F5A623] tracking-wider">
              ACTIVE
            </span>
            <span className="font-num text-[10px] text-[#98A3B3]">
              {currentAbility.activeCooldown}s CD
            </span>
          </div>
          <div className="font-display text-sm font-bold uppercase text-[#F1F3F5] truncate mt-0.5">
            {currentAbility.activeName}
          </div>
        </div>

        <div className="ob-panel-inset px-3 py-2 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3] tracking-wider">
              PASSIVE
            </span>
            <span className="font-num text-[10px] text-[#667385]">{currentAbility.badge}</span>
          </div>
          <div className="font-display text-sm font-bold uppercase text-[#F1F3F5] truncate mt-0.5">
            {currentAbility.passiveName}
          </div>
        </div>
      </div>
    </div>
  );

  const renderGameModeHub = () => (
    <div className="w-full ob-panel p-3 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
        <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#98A3B3]">
          OPERATION MODE
        </span>
        <span className="font-num text-[11px] font-bold text-[#F5A623]">
          {activeModeDef.multiplierText}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
              className={`min-h-[46px] py-2 px-2.5 rounded-lg border text-left flex items-center gap-2 transition-colors cursor-pointer min-w-0 ${
                isSelected
                  ? 'bg-[#1B222C] border-[#F5A623] text-[#F1F3F5]'
                  : 'bg-[#0E1218] border-[#222A36] text-[#98A3B3] hover:border-[#3B4758] hover:text-[#F1F3F5]'
              }`}
            >
              <ModeEmblem mode={mode.id} size={26} />
              <span className="font-display text-xs sm:text-[13px] font-bold uppercase tracking-wide truncate leading-tight">
                {SHORT_MODE_NAMES[mode.id] || mode.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mode Settings: Wraps cleanly so AI difficulty & bot counts never collide */}
      {selectedMode !== 'horde' && selectedMode !== 'boss_raid' && (
        <div className="mt-3 pt-2.5 border-t border-[#222A36] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3] mr-0.5">
              AI
            </span>
            {Object.values(BOT_DIFFICULTIES).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  onUpdateProfile({ botDifficulty: d.id });
                }}
                className={`px-2.5 py-1 min-h-[30px] rounded-md font-display text-xs font-bold uppercase tracking-wide border transition-colors cursor-pointer ${
                  selectedDifficulty === d.id
                    ? 'bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/60'
                    : 'bg-[#0E1218] text-[#98A3B3] border-[#222A36] hover:text-[#F1F3F5]'
                }`}
              >
                {d.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3] mr-0.5">
              BOTS
            </span>
            {[12, 24, 36].map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  onUpdateProfile({ botCount: count });
                }}
                className={`px-2.5 py-1 min-h-[30px] rounded-md font-num text-xs font-bold border transition-colors cursor-pointer ${
                  selectedBotCount === count
                    ? 'bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/60'
                    : 'bg-[#0E1218] text-[#98A3B3] border-[#222A36] hover:text-[#F1F3F5]'
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderDeployAndDock = () => (
    <div className="flex flex-col gap-2.5 shrink-0">
      <button
        id="btn-start-game"
        type="button"
        onClick={() => {
          playRetroButtonClick();
          stopLobbyMusic(0.3);
          onStartGame();
        }}
        className="ob-btn ob-btn-primary w-full !min-h-[52px] text-lg tracking-widest"
      >
        <Play className="w-5 h-5 fill-current shrink-0" />
        <span>DEPLOY TO ARENA</span>
      </button>

      <div className="w-full grid grid-cols-4 gap-2">
        <button
          id="btn-quick-missions"
          type="button"
          onClick={() => {
            playRetroButtonClick();
            onOpenMissions();
          }}
          className="ob-btn ob-btn-secondary !flex-col !gap-1 !py-2 !px-1 !min-h-[58px] min-w-0"
        >
          <Target className="w-4 h-4 text-[#F5A623] shrink-0" />
          <span className="text-[11px] sm:text-xs font-bold truncate w-full text-center">
            Missions
          </span>
        </button>

        <button
          id="btn-quick-ranks"
          type="button"
          onClick={() => {
            playRetroButtonClick();
            onOpenLeaderboard();
          }}
          className="ob-btn ob-btn-secondary !flex-col !gap-1 !py-2 !px-1 !min-h-[58px] min-w-0"
        >
          <Trophy className="w-4 h-4 text-[#F5A623] shrink-0" />
          <span className="text-[11px] sm:text-xs font-bold truncate w-full text-center">
            Ranks
          </span>
        </button>

        <button
          id="btn-quick-crate"
          type="button"
          onClick={() => {
            playRetroButtonClick();
            onOpenCrate?.();
          }}
          className="ob-btn ob-btn-secondary !flex-col !gap-1 !py-2 !px-1 !min-h-[58px] min-w-0 border-[#F5A623]/45"
        >
          <img
            src={GAME_ART.crate}
            alt=""
            aria-hidden="true"
            className="w-6 h-5 rounded object-cover border border-[#3B4758] shrink-0"
          />
          <span className="text-[11px] sm:text-xs font-bold text-[#F5A623] truncate w-full text-center">
            Crates
          </span>
        </button>

        <button
          id="btn-quick-shop"
          type="button"
          onClick={() => {
            playRetroButtonClick();
            onOpenShop('skins');
          }}
          className="ob-btn ob-btn-secondary !flex-col !gap-1 !py-2 !px-1 !min-h-[58px] min-w-0"
        >
          <ShoppingBag className="w-4 h-4 text-[#F5A623] shrink-0" />
          <span className="text-[11px] sm:text-xs font-bold truncate w-full text-center">
            Armory
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      id="lobby-view-container"
      className="relative w-full h-[100dvh] bg-[#0B0F13] text-[#F1F3F5] flex flex-col overflow-hidden select-none"
      style={{
        paddingTop: 'max(8px, env(safe-area-inset-top, 8px))',
        paddingBottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
        paddingLeft: 'max(10px, env(safe-area-inset-left, 10px))',
        paddingRight: 'max(10px, env(safe-area-inset-right, 10px))',
      }}
    >
      {/* Ordnance Bay Hangar Key Art Backdrop */}
      <DynamicCyberBackground archetype={inspectingSkin.archetype} />

      {/* Top Navigation Bar — zero overflow from 320px to desktop */}
      <header
        id="lobby-header-anchor"
        className={`relative z-10 w-full mx-auto flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-[#222A36] shrink-0 ${
          isLandscapeMode ? 'max-w-6xl' : 'max-w-xl'
        }`}
      >
        {/* Brand Identity */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#141921] border border-[#333F50] flex items-center justify-center shrink-0 overflow-hidden">
            <ModeEmblem mode="battle_royale" size={26} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-wider uppercase leading-none text-[#F1F3F5] truncate">
              SNAKE<span className="text-[#F5A623]">.IO</span>
            </h1>
            <p className="font-num text-[10px] text-[#98A3B3] uppercase tracking-widest mt-0.5 hidden xs:block truncate">
              ORDNANCE BAY
            </p>
          </div>
        </div>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="lobby-coins-display"
            type="button"
            onClick={() => {
              playRetroButtonClick();
              onOpenShop('skins');
            }}
            className="h-[38px] px-2.5 sm:px-3 rounded-[10px] bg-[#141921] border border-[#F5A623]/45 hover:border-[#F5A623] text-[#F5A623] flex items-center gap-1.5 font-num text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0"
            title="Open Armory"
          >
            <Coins className="w-3.5 h-3.5 shrink-0" />
            <span>${profile.coins.toLocaleString()}</span>
          </button>

          <button
            id="btn-toggle-sound"
            type="button"
            onClick={toggleSound}
            aria-label={muted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
            title={muted ? 'Unmute SFX' : 'Mute SFX'}
            className={`ob-btn-icon ${
              muted ? '!border-[#E5484D]/60 !text-[#E5484D]' : '!text-[#F1F3F5]'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            id="btn-toggle-bgm"
            type="button"
            onClick={() => {
              playRetroButtonClick();
              toggleLobbyMusic();
            }}
            aria-label={bgmPlaying ? 'Pause Lobby Music' : 'Play Lobby Music'}
            title={bgmPlaying ? 'Pause Music' : 'Play Music'}
            className={`ob-btn-icon ${
              bgmPlaying ? '!border-[#F5A623]/60 !text-[#F5A623]' : ''
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          {onOpenHudCustomizer && (
            <button
              id="btn-lobby-hud-layout"
              type="button"
              onClick={() => {
                playRetroButtonClick();
                onOpenHudCustomizer();
              }}
              aria-label="Customize HUD Controls"
              title="Customize HUD Controls"
              className="ob-btn-icon hidden xs:inline-flex"
            >
              <Sliders className="w-4 h-4" />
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
              <SettingsIcon className="w-4 h-4" />
            </button>
          )}

          <button
            id="btn-lobby-fullscreen"
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            title="Fullscreen"
            className="ob-btn-icon hidden md:inline-flex"
          >
            {isFullscreen ? <Minimize className="w-4 h-4 text-[#F5A623]" /> : <Maximize className="w-4 h-4" />}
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
            aria-label={isLandscapeMode ? 'Switch to Portrait Layout' : 'Switch to Landscape Layout'}
            title={isLandscapeMode ? 'Switch to Portrait Layout' : 'Switch to Landscape Layout'}
            className="ob-btn ob-btn-secondary !min-h-[38px] !px-2.5 text-xs shrink-0"
          >
            {isLandscapeMode ? (
              <>
                <Monitor className="w-4 h-4 text-[#F5A623] shrink-0" />
                <span className="hidden sm:inline">Wide</span>
              </>
            ) : (
              <>
                <Smartphone className="w-4 h-4 text-[#F5A623] shrink-0" />
                <span className="hidden sm:inline">Compact</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area — Clean inner scrolling, zero overlapping blocks */}
      <div className="relative z-10 flex-1 min-h-0 ob-scroll scrollbar-thin">
        {isLandscapeMode ? (
          <main className="w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-3 pb-3">
            {/* Left Column: Pilot, Season Pass, Loadout Strip, Chassis & Modes */}
            <div className="md:col-span-6 flex flex-col gap-2.5 min-w-0">
              {renderCallsignBar()}
              <BattlePassTracker
                profile={profile}
                onUpdateProfile={onUpdateProfile}
                onOpenPass={() => {
                  playRetroButtonClick();
                  setShowBattlePassModal(true);
                }}
              />
              {renderCustomizationBar()}
              {renderArchetypesCarousel()}
              {renderGameModeHub()}
            </div>

            {/* Right Column: Live Chassis Showcase + Primary Deploy & Quick Dock */}
            <div className="md:col-span-6 flex flex-col justify-between gap-3 min-w-0">
              {renderSnakePreviewCard()}
              {renderDeployAndDock()}
            </div>
          </main>
        ) : (
          <main className="w-full max-w-xl mx-auto flex flex-col gap-2.5 pb-4">
            {renderCallsignBar()}
            {renderSnakePreviewCard()}
            {renderDeployAndDock()}
            {renderGameModeHub()}
            {renderArchetypesCarousel()}
            {renderCustomizationBar()}
            <BattlePassTracker
              profile={profile}
              onUpdateProfile={onUpdateProfile}
              onOpenPass={() => {
                playRetroButtonClick();
                setShowBattlePassModal(true);
              }}
            />
          </main>
        )}
      </div>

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
