import { HudLayoutConfig } from '../types';

const STORAGE_KEY = 'snake2_hud_layout_v2';

export const DEFAULT_HUD_LAYOUT: HudLayoutConfig = {
  isFloatingJoystick: true,
  joystick: {
    x: 18,
    y: 80,
    scale: 1.0,
    opacity: 0.9,
    visible: true,
  },
  boostBtn: {
    x: 80,
    y: 82,
    scale: 1.0,
    opacity: 0.94,
    visible: true,
  },
  abilityBtn: {
    x: 91,
    y: 78,
    scale: 1.0,
    opacity: 0.96,
    visible: true,
  },
  statsBar: {
    x: 5,
    y: 2,
    scale: 1.0,
    opacity: 1.0,
    visible: true,
  },
  minimap: {
    x: 94,
    y: 12,
    scale: 1.0,
    opacity: 0.95,
    visible: true,
  },
  leaderboard: {
    x: 94,
    y: 2,
    scale: 1.0,
    opacity: 0.95,
    visible: true,
  },
};

export function loadHudLayout(): HudLayoutConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('snake2_hud_layout_v1');
    if (!raw) return { ...DEFAULT_HUD_LAYOUT };
    const parsed = JSON.parse(raw);
    return {
      isFloatingJoystick:
        typeof parsed.isFloatingJoystick === 'boolean'
          ? parsed.isFloatingJoystick
          : DEFAULT_HUD_LAYOUT.isFloatingJoystick,
      joystick: { ...DEFAULT_HUD_LAYOUT.joystick, ...parsed.joystick },
      boostBtn: { ...DEFAULT_HUD_LAYOUT.boostBtn, ...parsed.boostBtn },
      abilityBtn: { ...DEFAULT_HUD_LAYOUT.abilityBtn, ...parsed.abilityBtn },
      statsBar: { ...DEFAULT_HUD_LAYOUT.statsBar, ...parsed.statsBar },
      minimap: { ...DEFAULT_HUD_LAYOUT.minimap, ...parsed.minimap },
      leaderboard: { ...DEFAULT_HUD_LAYOUT.leaderboard, ...parsed.leaderboard },
    };
  } catch {
    return { ...DEFAULT_HUD_LAYOUT };
  }
}

export function saveHudLayout(config: HudLayoutConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function resetHudLayout(): HudLayoutConfig {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return { ...DEFAULT_HUD_LAYOUT };
}
