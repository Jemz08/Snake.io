import {
  setMasterVolume,
  setMusicVolume,
  setSfxVolume,
  setSoundMuted,
  setMusicMuted,
  setRetroSfxMode,
  getSoundMuted,
  getMusicMuted,
  getMasterVolume,
  getMusicVolume,
  getSfxVolume,
  startLobbyMusic,
  stopLobbyMusic,
  isLobbyMusicPlaying,
} from './audio';

export type TargetFpsOption = 60 | 90 | 120 | 144 | 'unlimited';
export type VfxQuality = 'low' | 'medium' | 'high';

export interface GameSettings {
  targetFps: TargetFpsOption;
  masterVolume: number; // 0-100
  musicVolume: number; // 0-100
  sfxVolume: number; // 0-100
  soundMuted: boolean;
  musicMuted: boolean;
  retroSfxMode: boolean;
  highPerformanceMode: boolean; // lowers DPR on high-DPI screens for smooth 120Hz/144Hz
  screenShake: boolean;
  graphicsQuality: 'performance' | 'balanced' | 'high';
  vfxQuality: VfxQuality; // HIGH: full auras + pixel VFX; MEDIUM: balanced mobile; LOW: minimal
}

const SETTINGS_KEY = 'cyber_snake_game_settings_v1';

function detectDefaultVfxQuality(): VfxQuality {
  if (typeof window === 'undefined') return 'high';
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
  const small = window.innerWidth < 760 || window.innerHeight < 500;
  return coarse && small ? 'medium' : 'high';
}

export const DEFAULT_SETTINGS: GameSettings = {
  targetFps: 120, // Default to 120 FPS for high-refresh devices like Dimensity 8350 Ultimate!
  masterVolume: 80,
  musicVolume: 70,
  sfxVolume: 80,
  soundMuted: false,
  musicMuted: false,
  retroSfxMode: true,
  highPerformanceMode: false,
  screenShake: true,
  graphicsQuality: 'balanced',
  vfxQuality: detectDefaultVfxQuality(),
};

let currentSettings: GameSettings = { ...DEFAULT_SETTINGS };

// Load settings on startup
export function loadGameSettings(): GameSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      currentSettings = { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch {
    currentSettings = { ...DEFAULT_SETTINGS };
  }

  // Sync with audio subsystem
  setMasterVolume(currentSettings.masterVolume / 100);
  setMusicVolume(currentSettings.musicVolume / 100);
  setSfxVolume(currentSettings.sfxVolume / 100);
  setSoundMuted(currentSettings.soundMuted);
  setMusicMuted(currentSettings.musicMuted);
  setRetroSfxMode(currentSettings.retroSfxMode);

  return currentSettings;
}

export function getGameSettings(): GameSettings {
  return currentSettings;
}

export const getSettings = getGameSettings;
export const saveSettings = saveGameSettings;

export function saveGameSettings(settings: Partial<GameSettings>): GameSettings {
  currentSettings = { ...currentSettings, ...settings };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(currentSettings));
    } catch {
      // ignore
    }
  }

  // Apply to audio engine
  if (settings.masterVolume !== undefined) {
    setMasterVolume(settings.masterVolume / 100);
  }
  if (settings.musicVolume !== undefined) {
    setMusicVolume(settings.musicVolume / 100);
  }
  if (settings.sfxVolume !== undefined) {
    setSfxVolume(settings.sfxVolume / 100);
  }
  if (settings.soundMuted !== undefined) {
    setSoundMuted(settings.soundMuted);
  }
  if (settings.musicMuted !== undefined) {
    setMusicMuted(settings.musicMuted);
  }
  if (settings.retroSfxMode !== undefined) {
    setRetroSfxMode(settings.retroSfxMode);
  }

  // Notify listeners
  listeners.forEach((fn) => fn(currentSettings));

  return currentSettings;
}

type SettingsListener = (s: GameSettings) => void;
const listeners = new Set<SettingsListener>();

export function subscribeSettings(callback: SettingsListener): () => void {
  listeners.add(callback);
  callback(currentSettings);
  return () => {
    listeners.delete(callback);
  };
}
