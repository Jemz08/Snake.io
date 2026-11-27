import crateArtwork from '../assets/images/scifi_weapon_crate_asset_1790341466198.jpg';
import arenaFloorArtwork from '../assets/images/arena_scifi_metal_floor_1790341451756.jpg';
import bossHydraArtwork from '../assets/images/scifi_mecha_hydra_boss_1790341479724.jpg';
import bountyHvtArtwork from '../assets/images/scifi_cyber_bounty_hvt_1790341500582.jpg';
import energyBatteryArtwork from '../assets/images/scifi_energy_battery_pickup_1790341490783.jpg';
import { GameMode, WeaponType } from '../types';

export const GAME_ART = {
  crate: crateArtwork,
  arenaFloor: arenaFloorArtwork,
  bossHydra: bossHydraArtwork,
  bountyHvt: bountyHvtArtwork,
  energyBattery: energyBatteryArtwork,
  hangarBackdrop: '/assets/ui/hangar-backdrop.webp',
} as const;

export const MODE_ICON_URLS: Record<GameMode, string> = {
  battle_royale: '/assets/ui/modes/battle_royale.webp',
  boss_raid: '/assets/ui/modes/boss_raid.webp',
  bounty_hunt: '/assets/ui/modes/bounty_hunt.webp',
  horde: '/assets/ui/modes/horde.webp',
  instant_death: '/assets/ui/modes/instant_death.webp',
  pellet_rush: '/assets/ui/modes/pellet_rush.webp',
};

export const WEAPON_ICON_URLS: Record<Exclude<WeaponType, null> | 'boost' | 'shield', string> = {
  grenade: '/assets/ui/weapons/grenade.webp',
  pistol: '/assets/ui/weapons/pistol.webp',
  ar: '/assets/ui/weapons/ar.webp',
  sniper: '/assets/ui/weapons/sniper.webp',
  boost: '/assets/ui/weapons/boost.webp',
  shield: '/assets/ui/weapons/shield.webp',
};
