import { ArenaThemeId } from '../../types';

export interface ArenaThemeDef {
  id: ArenaThemeId;
  name: string;
  tagline: string;
  // Ground & terrain surface ramp (deliberately dark matte so snakes & orbs stay crisp)
  abyssColor: string;
  groundBase: string;
  groundGrainLight: string;
  groundGrainDark: string;
  groundCrevice: string;
  terrainPatches: [string, string, string];
  sanctumStone: string;
  sanctumTrim: string;
  // Environmental prop palettes
  rockBase: string;
  rockMid: string;
  rockHighlight: string;
  crystalCore: string;
  crystalEdge: string;
  crystalSpec: string;
  floraBase: string;
  floraTip: string;
  floraStyle: 'fern' | 'tendril' | 'ice_reed' | 'ember_vent' | 'vine' | 'conduit';
  // Solid collision obstacle appearance
  obstacleBody: string;
  obstacleCap: string;
  obstacleRune: string;
  // Atmospheric motes & boundary
  moteColors: [string, string];
  boundaryRim: string;
  boundaryWall: string;
  // Curated collectible orb palette (vibrant, clean figure-ground pop)
  orbPalette: string[];
}

export const ARENA_THEMES: Record<ArenaThemeId, ArenaThemeDef> = {
  mystic_forest: {
    id: 'mystic_forest',
    name: 'Mystic Forest',
    tagline: 'Mossy obsidian stone, bioluminescent ferns, and amber crystal groves',
    abyssColor: '#05080A',
    groundBase: '#0C1317',
    groundGrainLight: 'rgba(130, 178, 166, 0.045)',
    groundGrainDark: 'rgba(3, 7, 10, 0.28)',
    groundCrevice: 'rgba(72, 118, 108, 0.08)',
    terrainPatches: [
      'rgba(18, 36, 34, 0.42)',
      'rgba(14, 24, 30, 0.46)',
      'rgba(22, 42, 36, 0.32)',
    ],
    sanctumStone: '#131D22',
    sanctumTrim: 'rgba(94, 206, 178, 0.22)',
    rockBase: '#151E24',
    rockMid: '#1E2A31',
    rockHighlight: '#2D3D46',
    crystalCore: '#2DD4BF',
    crystalEdge: '#0F766E',
    crystalSpec: '#CCFBF1',
    floraBase: '#144239',
    floraTip: '#34D399',
    floraStyle: 'fern',
    obstacleBody: '#162027',
    obstacleCap: '#202E37',
    obstacleRune: '#2DD4BF',
    moteColors: ['rgba(110, 231, 183, 0.55)', 'rgba(251, 191, 36, 0.48)'],
    boundaryRim: '#34D399',
    boundaryWall: '#142228',
    orbPalette: ['#34D399', '#38BDF8', '#FBBF24', '#F472B6', '#A78BFA', '#FB923C'],
  },
  cosmic_void: {
    id: 'cosmic_void',
    name: 'Cosmic Void',
    tagline: 'Deep astral basalt, floating starlight shards, and violet rifts',
    abyssColor: '#05050A',
    groundBase: '#0B0C16',
    groundGrainLight: 'rgba(167, 139, 250, 0.045)',
    groundGrainDark: 'rgba(3, 3, 9, 0.30)',
    groundCrevice: 'rgba(139, 92, 246, 0.08)',
    terrainPatches: [
      'rgba(26, 20, 48, 0.40)',
      'rgba(15, 19, 38, 0.46)',
      'rgba(34, 22, 56, 0.30)',
    ],
    sanctumStone: '#131526',
    sanctumTrim: 'rgba(167, 139, 250, 0.24)',
    rockBase: '#161728',
    rockMid: '#212238',
    rockHighlight: '#333654',
    crystalCore: '#A78BFA',
    crystalEdge: '#6D28D9',
    crystalSpec: '#EDE9FE',
    floraBase: '#312E81',
    floraTip: '#818CF8',
    floraStyle: 'tendril',
    obstacleBody: '#15172A',
    obstacleCap: '#21243E',
    obstacleRune: '#A78BFA',
    moteColors: ['rgba(196, 181, 253, 0.52)', 'rgba(56, 189, 248, 0.45)'],
    boundaryRim: '#A78BFA',
    boundaryWall: '#18152C',
    orbPalette: ['#C084FC', '#38BDF8', '#FACC15', '#FB7185', '#34D399', '#F472B6'],
  },
  frozen_realm: {
    id: 'frozen_realm',
    name: 'Frozen Realm',
    tagline: 'Glacial black slate, frost prisms, and drifting aurora dust',
    abyssColor: '#05090F',
    groundBase: '#0B131D',
    groundGrainLight: 'rgba(186, 230, 253, 0.05)',
    groundGrainDark: 'rgba(4, 9, 16, 0.28)',
    groundCrevice: 'rgba(125, 211, 252, 0.09)',
    terrainPatches: [
      'rgba(18, 35, 52, 0.42)',
      'rgba(14, 27, 42, 0.45)',
      'rgba(24, 46, 66, 0.30)',
    ],
    sanctumStone: '#12202E',
    sanctumTrim: 'rgba(125, 211, 252, 0.24)',
    rockBase: '#152333',
    rockMid: '#1F3348',
    rockHighlight: '#34506B',
    crystalCore: '#38BDF8',
    crystalEdge: '#0369A1',
    crystalSpec: '#E0F2FE',
    floraBase: '#164E63',
    floraTip: '#67E8F9',
    floraStyle: 'ice_reed',
    obstacleBody: '#142231',
    obstacleCap: '#1E3349',
    obstacleRune: '#38BDF8',
    moteColors: ['rgba(186, 230, 253, 0.55)', 'rgba(103, 232, 249, 0.42)'],
    boundaryRim: '#38BDF8',
    boundaryWall: '#132537',
    orbPalette: ['#38BDF8', '#FBBF24', '#34D399', '#F472B6', '#A78BFA', '#FB923C'],
  },
  volcanic_arena: {
    id: 'volcanic_arena',
    name: 'Volcanic Arena',
    tagline: 'Charred basalt plates, cooling magma veins, and ember ash',
    abyssColor: '#090606',
    groundBase: '#140F10',
    groundGrainLight: 'rgba(251, 146, 60, 0.045)',
    groundGrainDark: 'rgba(8, 4, 4, 0.34)',
    groundCrevice: 'rgba(234, 88, 12, 0.11)',
    terrainPatches: [
      'rgba(34, 20, 18, 0.44)',
      'rgba(26, 17, 19, 0.46)',
      'rgba(44, 22, 16, 0.32)',
    ],
    sanctumStone: '#1D1516',
    sanctumTrim: 'rgba(249, 115, 22, 0.26)',
    rockBase: '#1E181A',
    rockMid: '#2B2224',
    rockHighlight: '#413336',
    crystalCore: '#F97316',
    crystalEdge: '#9A3412',
    crystalSpec: '#FED7AA',
    floraBase: '#451A03',
    floraTip: '#FB923C',
    floraStyle: 'ember_vent',
    obstacleBody: '#1E1618',
    obstacleCap: '#2B2023',
    obstacleRune: '#F97316',
    moteColors: ['rgba(251, 146, 60, 0.58)', 'rgba(253, 224, 71, 0.44)'],
    boundaryRim: '#F97316',
    boundaryWall: '#261716',
    orbPalette: ['#FBBF24', '#38BDF8', '#34D399', '#F472B6', '#A78BFA', '#FB7185'],
  },
  ancient_ruins: {
    id: 'ancient_ruins',
    name: 'Ancient Ruins',
    tagline: 'Weathered temple flagstones, forged gold inlay, and ivy tendrils',
    abyssColor: '#07080A',
    groundBase: '#111418',
    groundGrainLight: 'rgba(232, 163, 42, 0.045)',
    groundGrainDark: 'rgba(5, 7, 10, 0.30)',
    groundCrevice: 'rgba(232, 163, 42, 0.08)',
    terrainPatches: [
      'rgba(26, 30, 36, 0.45)',
      'rgba(22, 27, 29, 0.44)',
      'rgba(34, 32, 26, 0.32)',
    ],
    sanctumStone: '#191E24',
    sanctumTrim: 'rgba(232, 163, 42, 0.26)',
    rockBase: '#1B2027',
    rockMid: '#272E37',
    rockHighlight: '#3B4451',
    crystalCore: '#E8A32A',
    crystalEdge: '#92400E',
    crystalSpec: '#FEF3C7',
    floraBase: '#1E3A2F',
    floraTip: '#4ADE80',
    floraStyle: 'vine',
    obstacleBody: '#1A2028',
    obstacleCap: '#252E39',
    obstacleRune: '#E8A32A',
    moteColors: ['rgba(232, 163, 42, 0.50)', 'rgba(226, 232, 240, 0.36)'],
    boundaryRim: '#E8A32A',
    boundaryWall: '#1D222A',
    orbPalette: ['#E8A32A', '#38BDF8', '#34D399', '#F472B6', '#A78BFA', '#FB923C'],
  },
  cybernetic_arena: {
    id: 'cybernetic_arena',
    name: 'Cybernetic Arena',
    tagline: 'Brushed dark titanium plating, optical conduits, and slate monoliths',
    abyssColor: '#05070B',
    groundBase: '#0B1018',
    groundGrainLight: 'rgba(56, 189, 248, 0.04)',
    groundGrainDark: 'rgba(4, 7, 12, 0.30)',
    groundCrevice: 'rgba(6, 182, 212, 0.09)',
    terrainPatches: [
      'rgba(16, 25, 38, 0.44)',
      'rgba(13, 21, 32, 0.48)',
      'rgba(20, 32, 46, 0.30)',
    ],
    sanctumStone: '#121A26',
    sanctumTrim: 'rgba(6, 182, 212, 0.24)',
    rockBase: '#151E2B',
    rockMid: '#1F2C3D',
    rockHighlight: '#31445C',
    crystalCore: '#06B6D4',
    crystalEdge: '#155E75',
    crystalSpec: '#CFFAFE',
    floraBase: '#164E63',
    floraTip: '#22D3EE',
    floraStyle: 'conduit',
    obstacleBody: '#141D29',
    obstacleCap: '#1E2C3E',
    obstacleRune: '#06B6D4',
    moteColors: ['rgba(34, 211, 238, 0.50)', 'rgba(232, 163, 42, 0.40)'],
    boundaryRim: '#06B6D4',
    boundaryWall: '#131E2D',
    orbPalette: ['#22D3EE', '#E8A32A', '#34D399', '#F472B6', '#A78BFA', '#FB923C'],
  },
};

export const ARENA_THEME_LIST: ArenaThemeDef[] = [
  ARENA_THEMES.mystic_forest,
  ARENA_THEMES.ancient_ruins,
  ARENA_THEMES.cosmic_void,
  ARENA_THEMES.frozen_realm,
  ARENA_THEMES.volcanic_arena,
  ARENA_THEMES.cybernetic_arena,
];

export function getArenaTheme(id?: ArenaThemeId): ArenaThemeDef {
  if (!id) return ARENA_THEMES.mystic_forest;
  return ARENA_THEMES[id] || ARENA_THEMES.mystic_forest;
}
