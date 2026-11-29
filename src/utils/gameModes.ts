import { GameMode, GameModeDef, BotDifficulty } from '../types';

export const GAME_MODES: GameModeDef[] = [
  {
    id: 'battle_royale',
    name: 'Battle Royale',
    tagline: 'Last serpent standing',
    description: 'Open-arena skill battle. Outmaneuver rivals, time your signature ability, and claim top rank.',
    icon: 'BR',
    badgeColor: 'border-[rgba(232,163,42,0.4)] text-[#E8A32A] bg-[#19202B]',
    multiplierText: '1.0x rewards',
  },
  {
    id: 'boss_raid',
    name: 'Boss Raid',
    tagline: 'Mecha-Hydra encounter',
    description: 'Outplay the Mecha-Hydra. Dodge seismic shockwaves, break its power cores with skills, and survive the vortex.',
    icon: 'BOSS',
    badgeColor: 'border-[rgba(224,79,84,0.4)] text-[#E04F54] bg-[#19202B]',
    multiplierText: '4.0x rewards',
  },
  {
    id: 'bounty_hunt',
    name: 'Bounty Hunt',
    tagline: 'Track high-value targets',
    description: 'Follow the compass to cut off marked targets for cash bounties, or evade hunters as Most Wanted.',
    icon: 'HVT',
    badgeColor: 'border-[rgba(232,163,42,0.4)] text-[#E8A32A] bg-[#19202B]',
    multiplierText: '3.5x cash',
  },
  {
    id: 'horde',
    name: 'Horde Waves',
    tagline: 'Survive rogue drone waves',
    description: 'Hold out against escalating waves of swarmers and hunters leading up to the Wave 5 apex boss.',
    icon: 'PVE',
    badgeColor: 'border-[rgba(224,79,84,0.4)] text-[#E04F54] bg-[#19202B]',
    multiplierText: '2.0x XP & cash',
  },
  {
    id: 'instant_death',
    name: 'Hardcore 1-Hit',
    tagline: 'One hit eliminates',
    description: 'Zero margin for error. Any body cutoff, monolith strike, or direct ability hit eliminates instantly.',
    icon: '1HP',
    badgeColor: 'border-[rgba(224,79,84,0.4)] text-[#E04F54] bg-[#19202B]',
    multiplierText: '2.5x cash',
  },
  {
    id: 'pellet_rush',
    name: 'Pellet Rush',
    tagline: '90-second score sprint',
    description: '90-second timed arena with 3x orb value and dense energy clusters for rapid growth.',
    icon: '90S',
    badgeColor: 'border-[rgba(77,166,232,0.4)] text-[#4DA6E8] bg-[#19202B]',
    multiplierText: '3.0x score',
  },
];

export function getGameModeById(id?: GameMode): GameModeDef {
  return GAME_MODES.find((m) => m.id === id) || GAME_MODES[0];
}

export interface BotDifficultyConfig {
  id: BotDifficulty;
  name: string;
  tagline: string;
  speedScale: number;
  aimPrecision: number;
  fireCooldownMultiplier: number;
  reactionDelay: number;
  color: string;
}

export const BOT_DIFFICULTIES: Record<BotDifficulty, BotDifficultyConfig> = {
  casual: {
    id: 'casual',
    name: 'Casual',
    tagline: 'Relaxed pacing and forgiving maneuvers',
    speedScale: 0.9,
    aimPrecision: 0.6,
    fireCooldownMultiplier: 1.5,
    reactionDelay: 0.6,
    color: 'text-[#38B778] border-[rgba(56,183,120,0.4)] bg-[#19202B]',
  },
  tactical: {
    id: 'tactical',
    name: 'Tactical',
    tagline: 'Balanced flanking, cutoffs, and timed abilities',
    speedScale: 1.0,
    aimPrecision: 0.85,
    fireCooldownMultiplier: 1.0,
    reactionDelay: 0.35,
    color: 'text-[#4DA6E8] border-[rgba(77,166,232,0.4)] bg-[#19202B]',
  },
  nightmare: {
    id: 'nightmare',
    name: 'Nightmare',
    tagline: 'Aggressive boost cutoffs and sharp evasion',
    speedScale: 1.15,
    aimPrecision: 0.98,
    fireCooldownMultiplier: 0.75,
    reactionDelay: 0.15,
    color: 'text-[#E04F54] border-[rgba(224,79,84,0.4)] bg-[#19202B]',
  },
};
