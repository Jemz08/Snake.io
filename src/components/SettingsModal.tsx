import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Sliders,
  Zap,
  Shield,
  Crosshair,
  Package,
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
  playRetroLaserSound,
  playRetroPowerupSound,
  playRetroVictoryFanfare,
  playRetroButtonClick,
} from '../utils/audio';
import { useFpsDetector } from '../utils/fpsDetector';
import { SNAKE_AVATARS, SnakeAvatarDef, getSnakeAvatarById } from '../utils/snakeAvatars';
import { WEAPONS } from '../utils/weapons';
import { SnakeAvatar } from './SnakeAvatar';
import { ModalShell, WeaponArtwork } from './ui/OrdnancePrimitives';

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
    className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer border ${
      checked
        ? 'bg-[#F5A623] border-[#FFCA66]'
        : 'bg-[#1B222C] border-[#333F50]'
    }`}
  >
    <span
      className={`block w-4 h-4 rounded-full transition-transform absolute top-[3px] left-[3px] ${
        checked ? 'translate-x-6 bg-[#0B0F13]' : 'translate-x-0 bg-[#98A3B3]'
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
    { id: 'mechanics' as const, label: 'Field Guide', icon: BookOpen },
  ];

  return (
    <ModalShell
      title="Settings"
      subtitle={`Display detected: ${fpsInfo.label}`}
      icon={<Sliders className="w-5 h-5" />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#98A3B3] truncate">Changes save automatically.</span>
          <button
            type="button"
            onClick={onClose}
            className="ob-btn ob-btn-primary !min-h-[36px] !px-5 text-xs shrink-0"
          >
            Done
          </button>
        </div>
      }
    >
      {/* Unified Tabs */}
      <div className="flex items-center gap-2 px-4 sm:px-5 py-2.5 border-b border-[#28313E] bg-[#0F1319] ob-scroll-x shrink-0">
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
              className={`ob-btn !min-h-[36px] !px-3.5 text-xs shrink-0 ${
                active ? 'ob-btn-primary' : 'ob-btn-ghost'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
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
              <Cpu className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed text-[#98A3B3]">
                <strong className="text-[#F1F3F5] block mb-0.5">High-Refresh Display Support</strong>
                Hardware refresh detected:{' '}
                <span className="font-num font-bold text-[#F5A623]">{fpsInfo.label}</span>.
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#98A3B3]">
                  Target Frame Rate
                </span>
                <span className="font-num text-xs font-bold text-[#F5A623]">
                  {settings.targetFps === 'unlimited' ? 'UNLOCKED' : `${settings.targetFps} FPS`}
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
                          ? 'bg-[#F5A623] border-[#FFCA66] text-[#0B0F13]'
                          : 'bg-[#141921] border-[#28313E] text-[#F1F3F5] hover:border-[#3B4758]'
                      }`}
                    >
                      <span className="font-num text-sm font-bold block leading-none">
                        {fps === 'unlimited' ? 'MAX' : fps}
                      </span>
                      <span
                        className={`font-num text-[10px] block mt-1 ${
                          isSelected ? 'text-[#0B0F13]/80' : 'text-[#98A3B3]'
                        }`}
                      >
                        {fps === 'unlimited' ? 'OPEN' : 'FPS'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ob-panel-inset p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="font-semibold text-sm text-[#F1F3F5] block">
                  High-FPS Thermal Saver
                </span>
                <span className="text-xs text-[#98A3B3] block mt-0.5">
                  Caps canvas scale to 1.25× DPR for steady 120Hz play without thermal throttling.
                </span>
              </div>
              <SwitchToggle
                checked={settings.highPerformanceMode}
                onToggle={() =>
                  onUpdateSettings({ highPerformanceMode: !settings.highPerformanceMode })
                }
                label="Toggle High-FPS Thermal Saver"
              />
            </div>

            <div className="ob-panel-inset p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="font-semibold text-sm text-[#F1F3F5] block">
                  Explosion Screen Shake
                </span>
                <span className="text-xs text-[#98A3B3] block mt-0.5">
                  Camera recoil feedback on grenades and heavy artillery hits.
                </span>
              </div>
              <SwitchToggle
                checked={settings.screenShake}
                onToggle={() => onUpdateSettings({ screenShake: !settings.screenShake })}
                label="Toggle Screen Shake"
              />
            </div>
          </div>
        )}

        {/* TAB 2: AUDIO */}
        {activeTab === 'audio' && (
          <div className="space-y-3.5">
            <div className="ob-panel-inset p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#141921] border border-[#28313E] flex items-center justify-center shrink-0">
                  {settings.soundMuted ? (
                    <VolumeX className="w-4 h-4 text-[#E5484D]" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#F5A623]" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="font-semibold text-sm text-[#F1F3F5] block">Mute All Audio</span>
                  <span className="text-xs text-[#98A3B3] block">
                    Silences weapons, music, and UI cues
                  </span>
                </div>
              </div>
              <SwitchToggle
                checked={settings.soundMuted}
                onToggle={() => onUpdateSettings({ soundMuted: !settings.soundMuted })}
                label="Mute All Audio"
              />
            </div>

            <div className="ob-panel-inset p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-extrabold uppercase text-[#98A3B3]">
                  Master Volume
                </span>
                <span className="font-num text-xs font-bold text-[#F5A623]">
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
                  <Music className="w-4 h-4 text-[#F5A623] shrink-0" />
                  <div className="min-w-0">
                    <span className="font-semibold text-sm text-[#F1F3F5] block">Lobby Music</span>
                    <span className="text-xs text-[#98A3B3] block">Synth soundtrack in hangar</span>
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
                  label="Toggle Lobby Music"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold uppercase text-[#98A3B3]">
                    Music Volume
                  </span>
                  <span className="font-num text-xs font-bold text-[#F5A623]">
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
                  className="ob-btn ob-btn-secondary !min-h-[34px] !px-3 text-xs"
                >
                  <Music className="w-3.5 h-3.5 text-[#F5A623]" />
                  <span>{isLobbyMusicPlaying() ? 'Pause Music' : 'Play Music'}</span>
                </button>
              </div>
            </div>

            <div className="ob-panel-inset p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-extrabold uppercase text-[#98A3B3]">
                  Weapons &amp; SFX Volume
                </span>
                <span className="font-num text-xs font-bold text-[#F5A623]">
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
                  <span className="font-semibold text-sm text-[#F1F3F5] block">
                    Arcade Retro SFX Mode
                  </span>
                  <span className="text-xs text-[#98A3B3] block">
                    8-bit chimes for pickups, blasters, powerups, and crate ticks
                  </span>
                </div>
                <SwitchToggle
                  checked={settings.retroSfxMode}
                  onToggle={() => onUpdateSettings({ retroSfxMode: !settings.retroSfxMode })}
                  label="Toggle Arcade Retro SFX"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <button
                  type="button"
                  onClick={playRetroCoinSound}
                  className="ob-btn ob-btn-secondary !min-h-[34px] !px-2 text-xs"
                >
                  <Coins className="w-3.5 h-3.5 text-[#F5A623]" />
                  <span>Coin</span>
                </button>
                <button
                  type="button"
                  onClick={() => playRetroLaserSound('ar')}
                  className="ob-btn ob-btn-secondary !min-h-[34px] !px-2 text-xs"
                >
                  <Zap className="w-3.5 h-3.5 text-[#F5A623]" />
                  <span>Laser</span>
                </button>
                <button
                  type="button"
                  onClick={playRetroPowerupSound}
                  className="ob-btn ob-btn-secondary !min-h-[34px] !px-2 text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F5A623]" />
                  <span>Powerup</span>
                </button>
                <button
                  type="button"
                  onClick={playRetroVictoryFanfare}
                  className="ob-btn ob-btn-secondary !min-h-[34px] !px-2 text-xs"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#F5A623]" />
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
                size={76}
                showGlow={false}
                showBadge={false}
                rounded="xl"
                className="border border-[#3B4758] shrink-0"
              />

              <div className="flex-1 min-w-0 w-full space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3] block">
                      Active Portrait
                    </span>
                    <span className="font-display text-lg font-extrabold uppercase text-[#F1F3F5]">
                      {activeAvatarDef.name}
                    </span>
                  </div>

                  {selectedSkinId && (
                    <button
                      type="button"
                      onClick={handleSyncWithEquippedSkin}
                      className="ob-btn ob-btn-secondary !min-h-[34px] !px-3 text-xs"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-[#F5A623]" />
                      <span>Match Chassis</span>
                    </button>
                  )}
                </div>

                <form onSubmit={handleNameSubmit} className="flex flex-wrap sm:flex-nowrap gap-2">
                  <input
                    type="text"
                    value={localName}
                    onChange={(e) => setLocalName(e.target.value.slice(0, 16))}
                    placeholder="Enter callsign"
                    className="flex-1 min-w-[160px] bg-[#141921] border border-[#333F50] focus:border-[#F5A623] rounded-lg px-3 py-2 text-sm font-semibold text-[#F1F3F5] outline-none"
                  />
                  <button
                    type="submit"
                    className="ob-btn ob-btn-primary !min-h-[40px] !px-4 text-xs shrink-0"
                  >
                    {nameSaved ? <Check className="w-4 h-4" /> : null}
                    <span>{nameSaved ? 'Saved' : 'Save Callsign'}</span>
                  </button>
                </form>
              </div>
            </div>

            {avatarSavedFeedback && (
              <div className="px-3.5 py-2 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>Equipped {avatarSavedFeedback} as your pilot portrait.</span>
              </div>
            )}

            <div className="ob-panel-inset p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#222A36]">
                <span className="font-display text-sm font-extrabold uppercase text-[#F1F3F5]">
                  Pilot Portraits ({filteredAvatars.length}/15)
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAvatarView('portrait')}
                    className={`ob-btn !min-h-[32px] !px-2.5 text-xs ${
                      avatarView === 'portrait' ? 'ob-btn-primary' : 'ob-btn-ghost'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Portraits</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvatarView('card')}
                    className={`ob-btn !min-h-[32px] !px-2.5 text-xs ${
                      avatarView === 'card' ? 'ob-btn-primary' : 'ob-btn-ghost'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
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
                    className={`h-7 px-2.5 rounded-md border font-num text-[11px] font-bold uppercase shrink-0 cursor-pointer transition-colors ${
                      avatarCategory === cat.id
                        ? 'bg-[#F5A623]/15 border-[#F5A623] text-[#F5A623]'
                        : 'bg-[#141921] border-[#28313E] text-[#98A3B3]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {avatarView === 'portrait' ? (
                <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {filteredAvatars.map((av) => {
                    const isEquipped = currentAvatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => handleSelectAvatar(av)}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                          isEquipped
                            ? 'bg-[#1D1810] border-[#F5A623]'
                            : 'bg-[#141921] border-[#28313E] hover:border-[#3B4758]'
                        }`}
                      >
                        <SnakeAvatar
                          avatarId={av.id}
                          size={52}
                          showGlow={false}
                          showBadge={false}
                          rounded="xl"
                        />
                        <span className="font-display text-xs font-bold uppercase text-[#F1F3F5] truncate w-full text-center">
                          {av.name.replace('²', '')}
                        </span>
                        <span
                          className={`font-num text-[10px] font-bold uppercase ${
                            isEquipped ? 'text-[#F5A623]' : 'text-[#98A3B3]'
                          }`}
                        >
                          {isEquipped ? 'Active' : 'Select'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {filteredAvatars.map((av) => {
                    const isEquipped = currentAvatarId === av.id;
                    return (
                      <div
                        key={av.id}
                        onClick={() => handleSelectAvatar(av)}
                        className={`relative rounded-xl overflow-hidden cursor-pointer border-2 ${
                          isEquipped ? 'border-[#F5A623]' : 'border-transparent'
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
          <div className="space-y-3 text-xs leading-relaxed text-[#98A3B3]">
            <div className="ob-panel-inset p-3.5 space-y-1.5">
              <h3 className="font-display text-sm font-extrabold uppercase text-[#F1F3F5] flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#F5A623]" />
                <span>Controls &amp; Movement</span>
              </h3>
              <p>
                <strong className="text-[#F1F3F5]">Steer:</strong> Drag anywhere on the left half of
                the screen (Floating Joystick) or steer with the cursor on desktop.
              </p>
              <p>
                <strong className="text-[#F1F3F5]">Boost:</strong> Hold Boost (or Shift) to surge
                forward. Hold and drag Aim &amp; Fire to lock targets; press E or F to trigger your
                chassis ability.
              </p>
            </div>

            <div className="ob-panel-inset p-3.5 space-y-2.5">
              <h3 className="font-display text-sm font-extrabold uppercase text-[#F1F3F5] flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-[#F5A623]" />
                <span>Weapon Classes</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['grenade', 'pistol', 'ar', 'sniper'] as const).map((wKey) => {
                  const w = WEAPONS[wKey];
                  return (
                    <div
                      key={wKey}
                      className="p-2.5 rounded-lg bg-[#141921] border border-[#28313E] flex items-start gap-2.5"
                    >
                      <WeaponArtwork weapon={wKey} size={32} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-sm font-extrabold uppercase text-[#F1F3F5]">
                            {w.name}
                          </span>
                          <span className="font-num text-[10px] font-bold text-[#F5A623]">
                            {w.damage} DMG
                          </span>
                        </div>
                        <span className="text-[11px] text-[#98A3B3] block mt-0.5">
                          ×{w.ammo} ammo · {w.badge.toLowerCase()}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="ob-panel-inset p-3.5 space-y-1.5">
              <h3 className="font-display text-sm font-extrabold uppercase text-[#F1F3F5] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#F5A623]" />
                <span>Bunkers, Shields &amp; Economy</span>
              </h3>
              <p>
                Shield cells add +100 HP barrier absorption. Arena bunkers block incoming rifle and
                sniper rounds. Eliminations award cash bounties usable in the Armory and Supply
                Crates ($1,000 per drop with automatic duplicate cashback).
              </p>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
