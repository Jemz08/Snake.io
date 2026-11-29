import { SnakeArchetype } from '../types';
import { SNAKE_ABILITY_CONFIGS, SnakeAbilityConfig } from '../game/abilities/abilityConfig';

export interface ArchetypeAbilityDef {
  archetype: SnakeArchetype;
  name: string;
  icon: string;
  iconKey: SnakeAbilityConfig['iconKey'];
  role: string;
  badge: string;
  themeColor: string;
  glowColor: string;
  activeName: string;
  activeShortDesc: string;
  activeDesc: string;
  counterplay: string;
  activeCooldown: number;
  activeDuration: number;
  passiveName: string;
  passiveDesc: string;
}

export const ARCHETYPE_ABILITIES: Record<SnakeArchetype, ArchetypeAbilityDef> = Object.fromEntries(
  (Object.keys(SNAKE_ABILITY_CONFIGS) as SnakeArchetype[]).map((key) => {
    const cfg = SNAKE_ABILITY_CONFIGS[key];
    return [
      key,
      {
        archetype: cfg.archetype,
        name: cfg.snakeName,
        icon: key === 'blackhole' ? 'void' : key,
        iconKey: cfg.iconKey,
        role: cfg.role,
        badge: cfg.badge,
        themeColor: cfg.themeColor,
        glowColor: cfg.glowColor,
        activeName: cfg.activeName,
        activeShortDesc: cfg.activeShortDesc,
        activeDesc: cfg.activeDesc,
        counterplay: cfg.counterplay,
        activeCooldown: cfg.params.cooldown,
        activeDuration: cfg.params.duration,
        passiveName: cfg.passiveName,
        passiveDesc: cfg.passiveDesc,
      },
    ];
  })
) as Record<SnakeArchetype, ArchetypeAbilityDef>;

export function getArchetypeAbility(archetype?: SnakeArchetype): ArchetypeAbilityDef {
  if (!archetype) return ARCHETYPE_ABILITIES.cyber;
  return ARCHETYPE_ABILITIES[archetype] || ARCHETYPE_ABILITIES.cyber;
}
