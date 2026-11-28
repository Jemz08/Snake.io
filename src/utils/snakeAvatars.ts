import { SnakeArchetype } from '../types';

export type SnakeAvatarId =
  | 'angel'
  | 'devil'
  | 'void'
  | 'robot'
  | 'dragon'
  | 'cyber'
  | 'phoenix'
  | 'frost'
  | 'venom'
  | 'storm'
  | 'phantom'
  | 'vampire'
  | 'chrono'
  | 'ninja'
  | 'crystal'
  | 'alien';

export interface SnakeAvatarDef {
  id: SnakeAvatarId;
  name: string;
  archetype: SnakeArchetype;
  archetypeLabel: string;
  title: string;
  subtitle: string;
  badge: string;
  icon: string;
  themeColor: string;
  glowColor: string;
  borderColor: string;
  cardBg: string;
  eyeColor: string;
  category: 'celestial' | 'elemental' | 'tech' | 'shadow';
  description: string;
}

export const SNAKE_AVATARS: SnakeAvatarDef[] = [
  {
    id: 'angel',
    name: 'Seraphim Angel',
    archetype: 'angel',
    archetypeLabel: 'Angel',
    title: 'Divine Guardian',
    subtitle: 'Pearl armor & halo',
    badge: 'Guardian',
    icon: 'ANG',
    themeColor: '#E8A32A',
    glowColor: '#E8A32A',
    borderColor: '#E8A32A',
    cardBg: '#11161E',
    eyeColor: '#F5B43D',
    category: 'celestial',
    description: 'White pearl plating with golden halo crest and deflection shield.',
  },
  {
    id: 'devil',
    name: 'Infernal Devil',
    archetype: 'devil',
    archetypeLabel: 'Devil',
    title: 'Hellfire Overlord',
    subtitle: 'Obsidian & crimson horns',
    badge: 'Berserker',
    icon: 'DEV',
    themeColor: '#E04F54',
    glowColor: '#E04F54',
    borderColor: '#E04F54',
    cardBg: '#11161E',
    eyeColor: '#E04F54',
    category: 'shadow',
    description: 'Obsidian armor flanked by crimson barbs and soul-harvest scaling.',
  },
  {
    id: 'void',
    name: 'Cosmic Void',
    archetype: 'blackhole',
    archetypeLabel: 'Void',
    title: 'Event Horizon',
    subtitle: 'Obsidian & violet rift',
    badge: 'Singularity',
    icon: 'VOD',
    themeColor: '#A855F7',
    glowColor: '#A855F7',
    borderColor: '#A855F7',
    cardBg: '#11161E',
    eyeColor: '#C084FC',
    category: 'celestial',
    description: 'Dark cosmic plating with a central rift eye and gravity pull.',
  },
  {
    id: 'robot',
    name: 'Titan Colossus',
    archetype: 'robot',
    archetypeLabel: 'Robot',
    title: 'Heavy Automaton',
    subtitle: 'Titanium & cyan core',
    badge: 'Armored',
    icon: 'BOT',
    themeColor: '#4DA6E8',
    glowColor: '#4DA6E8',
    borderColor: '#4DA6E8',
    cardBg: '#11161E',
    eyeColor: '#4DA6E8',
    category: 'tech',
    description: 'Articulated silver shells with overclocked fire rate and auto-repair.',
  },
  {
    id: 'dragon',
    name: 'Imperial Dragon',
    archetype: 'dragon',
    archetypeLabel: 'Dragon',
    title: 'Armored Wyrm',
    subtitle: 'Golden horns & scales',
    badge: 'Draconic',
    icon: 'DRG',
    themeColor: '#E04F54',
    glowColor: '#E8A32A',
    borderColor: '#E04F54',
    cardBg: '#11161E',
    eyeColor: '#E8A32A',
    category: 'elemental',
    description: 'Layered armored scales with flame breath cone and rear mitigation.',
  },
  {
    id: 'cyber',
    name: 'Cyber Viper',
    archetype: 'cyber',
    archetypeLabel: 'Cyber',
    title: 'Tactical Recon',
    subtitle: 'Carbon & dual neon trace',
    badge: 'Recon',
    icon: 'CYB',
    themeColor: '#22D3EE',
    glowColor: '#22D3EE',
    borderColor: '#22D3EE',
    cardBg: '#11161E',
    eyeColor: '#E879F9',
    category: 'tech',
    description: 'Stealth carbon frame with phase-dash decoy and tight turn agility.',
  },
  {
    id: 'phoenix',
    name: 'Solar Phoenix',
    archetype: 'phoenix',
    archetypeLabel: 'Phoenix',
    title: 'Immortal Rebirth',
    subtitle: 'Molten gold plumage',
    badge: 'Rebirth',
    icon: 'PHX',
    themeColor: '#F97316',
    glowColor: '#F97316',
    borderColor: '#F97316',
    cardBg: '#11161E',
    eyeColor: '#FACC15',
    category: 'elemental',
    description: 'Flame-feathered plates with scorching wake and one match rebirth.',
  },
  {
    id: 'frost',
    name: 'Glacial Wyrm',
    archetype: 'frost',
    archetypeLabel: 'Frost',
    title: 'Absolute Zero',
    subtitle: 'Faceted ice crystals',
    badge: 'Glacial',
    icon: 'FRS',
    themeColor: '#4DA6E8',
    glowColor: '#4DA6E8',
    borderColor: '#4DA6E8',
    cardBg: '#11161E',
    eyeColor: '#BAE6FD',
    category: 'elemental',
    description: 'Translucent glacial crystal armor that stacks slowing frost.',
  },
  {
    id: 'venom',
    name: 'Toxic Viper',
    archetype: 'venom',
    archetypeLabel: 'Venom',
    title: 'Corrosive Fang',
    subtitle: 'Charcoal & acid spikes',
    badge: 'Corrosive',
    icon: 'VNM',
    themeColor: '#38B778',
    glowColor: '#38B778',
    borderColor: '#38B778',
    cardBg: '#11161E',
    eyeColor: '#84CC16',
    category: 'elemental',
    description: 'Dark viper plating lined with acid veins and corrosion damage.',
  },
  {
    id: 'storm',
    name: 'Storm Raijin',
    archetype: 'storm',
    archetypeLabel: 'Storm',
    title: 'Chain Voltage',
    subtitle: 'Navy steel & arcs',
    badge: 'Voltage',
    icon: 'STM',
    themeColor: '#4DA6E8',
    glowColor: '#4DA6E8',
    borderColor: '#4DA6E8',
    cardBg: '#11161E',
    eyeColor: '#93C5FD',
    category: 'elemental',
    description: 'Charged steel helm with electric spine core and chain lightning.',
  },
  {
    id: 'phantom',
    name: 'Spectral Phantom',
    archetype: 'phantom',
    archetypeLabel: 'Phantom',
    title: 'Phase Infiltrator',
    subtitle: 'Ghostly skull & mist',
    badge: 'Spectral',
    icon: 'PHT',
    themeColor: '#A855F7',
    glowColor: '#A855F7',
    borderColor: '#A855F7',
    cardBg: '#11161E',
    eyeColor: '#E9D5FF',
    category: 'shadow',
    description: 'Luminous spectral cowl able to phase cleanly through bunkers.',
  },
  {
    id: 'vampire',
    name: 'Gothic Vampire',
    archetype: 'vampire',
    archetypeLabel: 'Vampire',
    title: 'Crimson Fang',
    subtitle: 'Alabaster & bat wings',
    badge: 'Lifesteal',
    icon: 'VMP',
    themeColor: '#E04F54',
    glowColor: '#E04F54',
    borderColor: '#E04F54',
    cardBg: '#11161E',
    eyeColor: '#F43F5E',
    category: 'shadow',
    description: 'Scalloped crimson bat fins with health recovery on eliminations.',
  },
  {
    id: 'chrono',
    name: 'Temporal Chrono',
    archetype: 'chrono',
    archetypeLabel: 'Chrono',
    title: 'Time Warden',
    subtitle: 'Antique gold & clock dial',
    badge: 'Temporal',
    icon: 'CHR',
    themeColor: '#E8A32A',
    glowColor: '#E8A32A',
    borderColor: '#E8A32A',
    cardBg: '#11161E',
    eyeColor: '#FDE047',
    category: 'tech',
    description: 'Clockwork gold bezel housing a live dial and time-slow field.',
  },
  {
    id: 'ninja',
    name: 'Shadow Shinobi',
    archetype: 'ninja',
    archetypeLabel: 'Ninja',
    title: 'Blade Assassin',
    subtitle: 'Matte cowl & crimson sash',
    badge: 'Stealth',
    icon: 'NJA',
    themeColor: '#E04F54',
    glowColor: '#E04F54',
    borderColor: '#E04F54',
    cardBg: '#11161E',
    eyeColor: '#E04F54',
    category: 'shadow',
    description: 'Minimal stealth armor equipped with dash-slash and smoke escape.',
  },
  {
    id: 'crystal',
    name: 'Prism Crystal',
    archetype: 'crystal',
    archetypeLabel: 'Crystal',
    title: 'Deflective Prism',
    subtitle: 'Faceted gemstone body',
    badge: 'Reflect',
    icon: 'CRY',
    themeColor: '#C084FC',
    glowColor: '#C084FC',
    borderColor: '#C084FC',
    cardBg: '#11161E',
    eyeColor: '#E0F2FE',
    category: 'celestial',
    description: 'Refractive polygonal crystal body that deflects stray projectiles.',
  },
  {
    id: 'alien',
    name: 'Bio Xenomorph',
    archetype: 'alien',
    archetypeLabel: 'Alien',
    title: 'Hive Carapace',
    subtitle: 'Purple shell & lime pods',
    badge: 'Acid',
    icon: 'ALN',
    themeColor: '#38B778',
    glowColor: '#38B778',
    borderColor: '#38B778',
    cardBg: '#11161E',
    eyeColor: '#BEF264',
    category: 'shadow',
    description: 'Organic carapace armed with shield-melting acid bursts.',
  },
];

export function getSnakeAvatarById(id: string | undefined): SnakeAvatarDef {
  if (!id) return SNAKE_AVATARS[0];
  const norm = id.toLowerCase();
  const found = SNAKE_AVATARS.find((a) => a.id === norm || a.archetype === norm);
  if (found) return found;

  if (norm.includes('angel')) return SNAKE_AVATARS[0];
  if (norm.includes('devil')) return SNAKE_AVATARS[1];
  if (norm.includes('blackhole') || norm.includes('void')) return SNAKE_AVATARS[2];
  if (norm.includes('robot') || norm.includes('mecha')) return SNAKE_AVATARS[3];
  if (norm.includes('dragon')) return SNAKE_AVATARS[4];
  if (norm.includes('cyber')) return SNAKE_AVATARS[5];
  if (norm.includes('phoenix')) return SNAKE_AVATARS[6];
  if (norm.includes('frost')) return SNAKE_AVATARS[7];
  if (norm.includes('venom')) return SNAKE_AVATARS[8];
  if (norm.includes('storm')) return SNAKE_AVATARS[9];
  if (norm.includes('phantom')) return SNAKE_AVATARS[10];
  if (norm.includes('vampire')) return SNAKE_AVATARS[11];
  if (norm.includes('chrono')) return SNAKE_AVATARS[12];
  if (norm.includes('ninja')) return SNAKE_AVATARS[13];
  if (norm.includes('crystal') || norm.includes('quantum')) return SNAKE_AVATARS[14];
  if (norm.includes('alien')) return SNAKE_AVATARS[15];

  return SNAKE_AVATARS[0];
}
