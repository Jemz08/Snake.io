import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Sliders,
  Zap,
  Shield,
  Crosshair,
  BookOpen,
  User,
  Check,
  Smartphone,
  Cpu,
  Music,
  RotateCw,
  Layers,
  Coins,
  Trophy,
  Sparkles,
} from 'lucide-react';
import { GameSettings, TargetFpsOption } from '../utils/settings';
import {
  startLobbyMusic,
  stopLobbyMusic,
  isLobbyMusicPlaying,
  playRetroCoinSound,
  playAbilitySound,
  playRetroPowerupSound,
  playRetroVictoryFanfare,
  playRetroButtonClick,
} from '../utils/audio';
import { useFpsDetector } from '../utils/fpsDetector';
import { SNAKE_AVATARS, SnakeAvatarDef, getSnakeAvatarById } from '../utils/snakeAvatars';
import { SNAKE_ABILITY_CONFIGS } from '../game/abilities/abilityConfig';
import { SnakeAvatar } from './SnakeAvatar';
import { ModalShell, SkillIcon } from './ui/OrdnancePrimitives';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  playerName: string;
  onUpdatePlayerName: (newName: string) => void;
  selectedAvatarId?: string;
  onUpdateAvatarId?: (newAvatarId: string) => void;
  selectedSkinId?: string;
  initialTab?: 'performance' | 'audio' | 'profile' | 'mechanics';
}

const SwitchToggle: React.FC<{ checked: boolean; onToggle: () => void; label: string }> = ({
  checked,
  onToggle,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className={`w-11 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer border ${
      checked
        ? 'bg-[#E8A32A] border-[#F5B43D]/70'
        : 'bg-[#19202B] border-[rgba(232,238,246,0.16)]'
    }`}
  >
    <span
      className={`block w-4 h-4 rounded-full transition-transform absolute top-[3px] left-[3px] ${
        checked ? 'translate-x-5 bg-[#0A0D12]' : 'translate-x-0 bg-[#99A4B3]'
      }`}
    />
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  playerName,
  onUpdatePlayerName,
  selectedAvatarId = 'angel',
  onUpdateAvatarId,
  selectedSkinId,
  initialTab,
}) => {
  const [activeTab, setActiveTab] = useState<'performance' | 'audio' | 'profile' | 'mechanics'>(
    initialTab || 'performance'
  );
  const [localName, setLocalName] = useState(playerName);
  const [nameSaved, setNameSaved] = useState(false);
  const [currentAvatarId, setCurrentAvatarId] = useState<string>(selectedAvatarId);
  const [avatarCategory, setAvatarCategory] = useState<'all' | 'celestial' | 'elemental' | 'tech' | 'shadow'>('all');
  const [avatarView, setAvatarView] = useState<'portrait' | 'card'>('portrait');
  const [avatarSavedFeedback, setAvatarSavedFeedback] = useState<string | null>(null);
  const fpsInfo = useFpsDetector();

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    setCurrentAvatarId(selectedAvatarId);
  }, [selectedAvatarId]);

  useEffect(() => {
    setLocalName(playerName);
  }, [playerName]);

  if (!isOpen) return null;

  const handleSelectAvatar = (avatar: SnakeAvatarDef) => {
    playRetroButtonClick();
    setCurrentAvatarId(avatar.id);
    onUpdateAvatarId?.(avatar.id);
    setAvatarSavedFeedback(avatar.name);
    setTimeout(() => setAvatarSavedFeedback(null), 2200);
  };

  const handleSyncWithEquippedSkin = () => {
    if (!selectedSkinId) return;
    handleSelectAvatar(getSnakeAvatarById(selectedSkinId));
  };

  const filteredAvatars = SNAKE_AVATARS.filter((av) =>
    avatarCategory === 'all' ? true : av.category === avatarCategory
  );

  const activeAvatarDef = getSnakeAvatarById(currentAvatarId);
  const fpsOptions: TargetFpsOption[] = [60, 90, 120, 144, 'unlimited'];

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = localName.trim().slice(0, 16);
    if (clean) {
      onUpdatePlayerName(clean);
      setNameSaved(true);
      setTimeout(() => setNameSaved(false), 1800);
    }
  };

  const tabs = [
    { id: 'performance' as const, label: 'Display', icon: Zap },
    { id: 'audio' as const, label: 'Audio', icon: Volume2 },
    { id: 'profile' as const, label: 'Pilot', icon: User },
    { id: 'mechanics' as const, label: 'Field guide', icon: BookOpen },
  ];

  return (
    <ModalShell
      title="Settings"
      badge={fpsInfo.label}
      icon={<Sliders className="w-4 h-4" strokeWidth={1.75} />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="ob-btn ob-btn-primary chamfer-sm !h-9 !px-5 text-xs shrink-0"
          >
            Done
          </button>
        </div>
      }
    >
      {/* Unified Tabs */}
      <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2 border-b border-[rgba(232,238,246,0.08)] bg-[#0E1219] ob-scroll-x shrink-0">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playRetroButtonClick();
                setActiveTab(t.id);
              }}
              className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#19202B] text-[#EEF2F7] border border-[rgba(232,238,246,0.16)]'
                  : 'text-[#99A4B3] border border-transparent hover:text-[#EEF2F7]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 ob-scroll scrollbar-thin p-4 sm:p-5 space-y-4">
        {/* TAB 1: PERFORMANCE */}
        {activeTab === 'performance' && (
          <div className="space-y-4">
            <div className="ob-panel-inset p-3.5 flex items-start gap-3">
              <Cpu className="w-4 h-4 text-[#99A4B3] shrink-0 mt-0.5" strokeWidth={1.75} />
              <div className="text-xs leading-relaxed text-[#99A4B3]">
                <span className="text-[#EEF2F7] font-medium block mb-0.5">
                  High-refresh display
                </span>
                Detected refresh rate:{' '}
                <span className="font-num font-medium text-[#E8A32A]">{fpsInfo.label}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#99A4B3]">
                  Target frame rate
                </span>
                <span className="font-num text-xs font-medium text-[#E8A32A]">
                  {settings.targetFps === 'unlimited' ? 'Unlocked' : `${settings.targetFps} FPS`}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {fpsOptions.map((fps) => {
                  const isSelected = settings.targetFps === fps;
                  return (
                    <button
                      key={String(fps)}
                      type="button"
                      onClick={() => {
                        playRetroButtonClick();
                        onUpdateSettings({ targetFps: fps });
                      }}
                      className={`py-2.5 px-2 rounded-lg border text-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#E8A32A] border-[#F5B43D] text-[#0A0D12]'
                          : 'bg-[#11161E] border-[rgba(232,238,246,0.08)] text-[#EEF2F7] hover:bg-[#19202B]'
                      }`}
                    >
                      <span className="font-num text-sm font-medium block leading-none">
                        {fps === 'unlimited' ? 'Max' : fps}
                      </span>
                      <span
                        className={`font-num text-[11px] block mt-1 ${
                          isSelected ? 'text-[#0A0D12]/75' : 'text-[#6B7687]'
                        }`}
                      >
                        {fps === 'unlimited' ? 'Open' : 'FPS'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ob-panel-inset p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="font-medium text-sm text-[#EEF2F7] block">
                  Thermal saver
                </span>
                <span className="text-xs text-[#99A4B3] block mt-0.5">
                  Caps canvas scale at 1.25× DPR for steady 120Hz sessions.
                </span>
              </div>
              <SwitchToggle
                checked={settings.highPerformanceMode}
                onToggle={() =>
                  onUpdateSettings({ highPerformanceMode: !settings.highPerformanceMode })
                }
                label="Toggle thermal saver"
              />
            </div>

            <div className="ob-panel-inset p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-medium text-sm text-[#EEF2F7] block">
                    VFX &amp; aura quality
                  </span>
                  <span className="text-xs text-[#99A4B3] block mt-0.5">
                    Controls elemental auras, pixel-art VFX density, and trail pools.
                  </span>
                </div>
                <span className="font-num text-xs font-medium text-[#E8A32A] shrink-0 uppercase">
                  {settings.vfxQuality || 'high'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'low', label: 'Low', hint: 'Minimal auras' },
                    { id: 'medium', label: 'Medium', hint: 'Mobile balanced' },
                    { id: 'high', label: 'High', hint: 'Full pixel VFX' },
                  ] as const
                ).map((opt) => {
                  const isSelected = (settings.vfxQuality || 'high') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      id={`btn-vfx-quality-${opt.id}`}
                      type="button"
                      onClick={() => {
                        playRetroButtonClick();
                        onUpdateSettings({ vfxQuality: opt.id });
                      }}
                      className={`py-2 px-2 rounded-lg border text-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#E8A32A] border-[#F5B43D] text-[#0A0D12]'
                          : 'bg-[#11161E] border-[rgba(232,238,246,0.08)] text-[#EEF2F7] hover:bg-[#19202B]'
                      }`}
                    >
                      <span className="text-xs font-semibold block leading-none">{opt.label}</span>
                      <span
                        className={`text-[10px] block mt-1 ${
                          isSelected ? 'text-[#0A0D12]/80' : 'text-[#6B7687]'
                        }`}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ob-panel-inset p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="font-medium text-sm text-[#EEF2F7] block">
                  Impact screen shake
                </span>
                <span className="text-xs text-[#99A4B3] block mt-0.5">
                  Subtle camera punch on skill bursts, boss shockwaves, and eliminations.
                </span>
              </div>
              <SwitchToggle
                checked={settings.screenShake}
                onToggle={() => onUpdateSettings({ screenShake: !settings.screenShake })}
                label="Toggle screen shake"
              />
            </div>
          </div>
        )}

        {/* TAB 2: AUDIO */}
        {activeTab === 'audio' && (
          <div className="space-y-3.5">
            <div className="ob-panel-inset p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-md bg-[#11161E] border border-[rgba(232,238,246,0.08)] flex items-center justify-center shrink-0">
                  {settings.soundMuted ? (
                    <VolumeX className="w-4 h-4 text-[#E04F54]" strokeWidth={1.75} />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#99A4B3]" strokeWidth={1.75} />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="font-medium text-sm text-[#EEF2F7] block">Mute all audio</span>
                  <span className="text-xs text-[#99A4B3] block">
                    Silences abilities, music, and interface cues
                  </span>
                </div>
              </div>
              <SwitchToggle
                checked={settings.soundMuted}
                onToggle={() => onUpdateSettings({ soundMuted: !settings.soundMuted })}
                label="Mute all audio"
              />
            </div>

            <div className="ob-panel-inset p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#99A4B3]">
                  Master volume
                </span>
                <span className="font-num text-xs font-medium text-[#EEF2F7]">
                  {settings.masterVolume}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.masterVolume}
                onChange={(e) => onUpdateSettings({ masterVolume: Number(e.target.value) })}
                className="w-full ob-range"
                disabled={settings.soundMuted}
              />
            </div>

            <div className="ob-panel-inset p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Music className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                  <div className="min-w-0">
                    <span className="font-medium text-sm text-[#EEF2F7] block">Lobby music</span>
                    <span className="text-xs text-[#99A4B3] block">Synth track in hangar</span>
                  </div>
                </div>
                <SwitchToggle
                  checked={!settings.musicMuted}
                  onToggle={() => {
                    const newMuted = !settings.musicMuted;
                    onUpdateSettings({ musicMuted: newMuted });
                    if (newMuted) stopLobbyMusic(0.2);
                    else startLobbyMusic();
                  }}
                  label="Toggle lobby music"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#99A4B3]">
                    Music volume
                  </span>
                  <span className="font-num text-xs font-medium text-[#EEF2F7]">
                    {settings.musicVolume ?? 70}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={settings.musicVolume ?? 70}
                  onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                  className="w-full ob-range"
                  disabled={settings.soundMuted || settings.musicMuted}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (isLobbyMusicPlaying()) stopLobbyMusic(0.2);
                    else startLobbyMusic();
                  }}
                  className="ob-btn ob-btn-secondary !h-8 !px-3 text-xs"
                >
                  <Music className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
                  <span>{isLobbyMusicPlaying() ? 'Pause music' : 'Play music'}</span>
                </button>
              </div>
            </div>

            <div className="ob-panel-inset p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#99A4B3]">
                  Abilities &amp; SFX volume
                </span>
                <span className="font-num text-xs font-medium text-[#EEF2F7]">
                  {settings.sfxVolume}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.sfxVolume}
                onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                className="w-full ob-range"
                disabled={settings.soundMuted}
              />
            </div>

            <div className="ob-panel-inset p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-medium text-sm text-[#EEF2F7] block">
                    Retro arcade SFX
                  </span>
                  <span className="text-xs text-[#99A4B3] block">
                    Chiptune audio for orbs, abilities, powerups, and crate ticks
                  </span>
                </div>
                <SwitchToggle
                  checked={settings.retroSfxMode}
                  onToggle={() => onUpdateSettings({ retroSfxMode: !settings.retroSfxMode })}
                  label="Toggle retro arcade SFX"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <button
                  type="button"
                  onClick={playRetroCoinSound}
                  className="ob-btn ob-btn-secondary !h-8 !px-2 text-xs"
                >
                  <Coins className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
                  <span>Coin</span>
                </button>
                <button
                  type="button"
                  onClick={() => playAbilitySound('storm')}
                  className="ob-btn ob-btn-secondary !h-8 !px-2 text-xs"
                >
                  <Zap className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
                  <span>Skill</span>
                </button>
                <button
                  type="button"
                  onClick={playRetroPowerupSound}
                  className="ob-btn ob-btn-secondary !h-8 !px-2 text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
                  <span>Powerup</span>
                </button>
                <button
                  type="button"
                  onClick={playRetroVictoryFanfare}
                  className="ob-btn ob-btn-secondary !h-8 !px-2 text-xs"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
                  <span>Victory</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PILOT IDENTITY */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="ob-panel-inset p-4 flex flex-col sm:flex-row items-center gap-4">
              <SnakeAvatar
                avatarId={currentAvatarId}
                size={72}
                showGlow={false}
                showBadge={false}
                rounded="xl"
                className="bg-[#0A0D12] border border-[rgba(232,238,246,0.12)] shrink-0"
              />

              <div className="flex-1 min-w-0 w-full space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-[#6B7687] block">
                      Active portrait
                    </span>
                    <span className="text-base font-semibold text-[#EEF2F7]">
                      {activeAvatarDef.name}
                    </span>
                  </div>

                  {selectedSkinId && (
                    <button
                      type="button"
                      onClick={handleSyncWithEquippedSkin}
                      className="ob-btn ob-btn-secondary !h-8 !px-3 text-xs"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
                      <span>Match chassis</span>
                    </button>
                  )}
                </div>

                <form onSubmit={handleNameSubmit} className="flex flex-wrap sm:flex-nowrap gap-2">
                  <input
                    type="text"
                    value={localName}
                    onChange={(e) => setLocalName(e.target.value.slice(0, 16))}
                    placeholder="Enter callsign"
                    className="flex-1 min-w-[160px] h-9 bg-[#11161E] border border-[rgba(232,238,246,0.14)] focus:border-[#E8A32A] rounded-md px-3 text-sm font-medium text-[#EEF2F7] outline-none"
                  />
                  <button
                    type="submit"
                    className="ob-btn ob-btn-primary chamfer-sm !h-9 !px-4 text-xs shrink-0"
                  >
                    {nameSaved ? <Check className="w-3.5 h-3.5" strokeWidth={2} /> : null}
                    <span>{nameSaved ? 'Saved' : 'Save callsign'}</span>
                  </button>
                </form>
              </div>
            </div>

            {avatarSavedFeedback && (
              <div className="px-3.5 py-2 rounded-lg bg-[#38B778]/12 border border-[#38B778]/35 text-[#38B778] text-xs font-medium flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>Equipped {avatarSavedFeedback} as your pilot portrait.</span>
              </div>
            )}

            <div className="ob-panel-inset p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[rgba(232,238,246,0.08)]">
                <span className="text-sm font-medium text-[#EEF2F7]">
                  Pilot portraits{' '}
                  <span className="font-num text-xs text-[#6B7687]">
                    ({filteredAvatars.length}/{SNAKE_AVATARS.length})
                  </span>
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAvatarView('portrait')}
                    className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      avatarView === 'portrait'
                        ? 'bg-[#19202B] text-[#EEF2F7] border border-[rgba(232,238,246,0.16)]'
                        : 'text-[#99A4B3] border border-transparent hover:text-[#EEF2F7]'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Portraits</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvatarView('card')}
                    className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      avatarView === 'card'
                        ? 'bg-[#19202B] text-[#EEF2F7] border border-[rgba(232,238,246,0.16)]'
                        : 'text-[#99A4B3] border border-transparent hover:text-[#EEF2F7]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Cards</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 ob-scroll-x">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'celestial', label: 'Celestial' },
                    { id: 'elemental', label: 'Elemental' },
                    { id: 'tech', label: 'Tech' },
                    { id: 'shadow', label: 'Shadow' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setAvatarCategory(cat.id)}
                    className={`h-7 px-2.5 rounded-md border text-xs font-medium shrink-0 cursor-pointer transition-colors ${
                      avatarCategory === cat.id
                        ? 'bg-[#19202B] border-[#E8A32A]/60 text-[#EEF2F7]'
                        : 'bg-[#11161E] border-[rgba(232,238,246,0.08)] text-[#99A4B3] hover:text-[#EEF2F7]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {avatarView === 'portrait' ? (
                <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {filteredAvatars.map((av) => {
                    const isEquipped = currentAvatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => handleSelectAvatar(av)}
                        className={`relative p-2.5 rounded-lg border flex flex-col items-center gap-1.5 transition-colors cursor-pointer overflow-hidden ${
                          isEquipped
                            ? 'bg-[#19202B] border-[#E8A32A]/75'
                            : 'bg-[#11161E] border-[rgba(232,238,246,0.08)] hover:border-[rgba(232,238,246,0.16)]'
                        }`}
                      >
                        {isEquipped && (
                          <span className="absolute inset-x-0 top-0 h-0.5 bg-[#E8A32A]" aria-hidden="true" />
                        )}
                        <SnakeAvatar
                          avatarId={av.id}
                          size={52}
                          showBorder={false}
                          showGlow={false}
                          showBadge={false}
                          rounded="lg"
                          className="bg-[#0A0D12]"
                        />
                        <span className="text-xs font-medium text-[#EEF2F7] truncate w-full text-center">
                          {av.name.replace('²', '')}
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            isEquipped ? 'text-[#E8A32A]' : 'text-[#6B7687]'
                          }`}
                        >
                          {isEquipped ? 'Active' : 'Select'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {filteredAvatars.map((av) => {
                    const isEquipped = currentAvatarId === av.id;
                    return (
                      <div
                        key={av.id}
                        onClick={() => handleSelectAvatar(av)}
                        className={`relative rounded-lg overflow-hidden cursor-pointer border ${
                          isEquipped
                            ? 'border-[#E8A32A]'
                            : 'border-[rgba(232,238,246,0.08)] hover:border-[rgba(232,238,246,0.18)]'
                        }`}
                      >
                        <SnakeAvatar
                          avatarId={av.id}
                          variant="card"
                          showGlow={false}
                          className="w-full"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: FIELD GUIDE */}
        {activeTab === 'mechanics' && (
          <div className="space-y-3 text-xs leading-relaxed text-[#99A4B3]">
            <div className="ob-panel-inset p-3.5 space-y-1.5">
              <h3 className="text-sm font-medium text-[#EEF2F7] flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#99A4B3]" strokeWidth={1.75} />
                <span>Controls &amp; movement</span>
              </h3>
              <p>
                <span className="text-[#EEF2F7] font-medium">Steer:</span> Drag anywhere on the left
                half of the screen (floating joystick) or steer with your cursor on desktop.
              </p>
              <p>
                <span className="text-[#EEF2F7] font-medium">Boost &amp; skill:</span> Hold Boost
                (Left-click, Space, or Shift) to sprint and cut off rivals. Tap your Signature
                Ability button (Right-click, E, or F) to trigger your snake&apos;s unique skill.
              </p>
            </div>

            <div className="ob-panel-inset p-3.5 space-y-2.5">
              <h3 className="text-sm font-medium text-[#EEF2F7] flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-[#99A4B3]" strokeWidth={1.75} />
                <span>Signature snake abilities</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.values(SNAKE_ABILITY_CONFIGS).map((ab) => (
                  <div
                    key={ab.archetype}
                    className="p-2.5 rounded-lg bg-[#11161E] border border-[rgba(232,238,246,0.08)] flex items-start gap-2.5"
                  >
                    <div className="w-7 h-7 rounded-md bg-[#0A0D12] border border-[rgba(232,238,246,0.08)] flex items-center justify-center shrink-0 mt-0.5">
                      <SkillIcon iconKey={ab.iconKey} size={15} color={ab.themeColor} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#EEF2F7] truncate">
                          {ab.activeName}
                        </span>
                        <span className="font-num text-[10px] font-medium text-[#E8A32A] shrink-0">
                          {ab.params.cooldown}s
                        </span>
                      </div>
                      <span className="text-[11px] text-[#6B7687] block mt-0.5 leading-snug">
                        {ab.activeShortDesc}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="ob-panel-inset p-3.5 space-y-1.5">
              <h3 className="text-sm font-medium text-[#EEF2F7] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#99A4B3]" strokeWidth={1.75} />
                <span>Cutoffs, dodges &amp; arena cover</span>
              </h3>
              <p>
                Force opponents into your body, carved monoliths, or hazard trails to harvest their
                mass. Skimming past rival segments without colliding awards a Close Dodge bonus
                (+15 score). Shield orbs grant +100 barrier absorption for high-risk plays.
              </p>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
