import React, { useState, useEffect } from 'react';
import { SkinDef, DeathEffectDef, DeathEffectType, EmoteType } from '../types';
import { SKINS, getSkinById, RARITY_CONFIG } from '../utils/skins';
import { DEATH_EFFECTS, getDeathEffectById } from '../utils/deathEffects';
import { EMOTES, getEmoteById } from '../utils/emotes';
import { SnakePreviewCanvas } from './SnakePreviewCanvas';
import { DeathEffectPreviewCanvas } from './DeathEffectPreviewCanvas';
import { SnakeAvatar } from './SnakeAvatar';
import { ModalShell } from './ui/OrdnancePrimitives';
import {
  Coins,
  Check,
  Lock,
  Shield,
  Flame,
  Zap,
  Package,
  MessageSquare,
  Volume2,
  Radio,
  ShoppingBag,
} from 'lucide-react';
import {
  playRetroButtonClick,
  playAbilitySound,
  playCashSound,
  playShieldDeflectSound,
} from '../utils/audio';

interface SkinShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins: number;
  selectedSkinId: string;
  unlockedSkinIds: string[];
  selectedDeathEffectId: DeathEffectType;
  unlockedDeathEffectIds: DeathEffectType[];
  selectedEmoteId?: EmoteType;
  onSelectSkin: (skinId: string) => void;
  onBuySkin: (skin: SkinDef) => void;
  onSelectDeathEffect: (id: DeathEffectType) => void;
  onBuyDeathEffect: (effect: DeathEffectDef) => void;
  onSelectEmote?: (emoteId: EmoteType) => void;
  onOpenCrate?: () => void;
  initialTab?: 'skins' | 'death-effects' | 'taunts';
}

const ARCHETYPE_TRAITS: Record<string, { role: string; combat: string }> = {
  phoenix: { role: 'Burst Survivor', combat: 'Fire trail burns chasers · 1x explosive rebirth' },
  frost: { role: 'Crowd Control', combat: 'Ice trail slows enemies · Shots stack freeze' },
  venom: { role: 'Damage Over Time', combat: 'Toxic trail · Shots inflict corrosion' },
  storm: { role: 'Chain Assault', combat: 'Arc lightning shots · Boost shocks nearby snakes' },
  phantom: { role: 'Infiltrator', combat: 'Phase-shift passes cleanly through obstacles' },
  vampire: { role: 'Drain Tank', combat: 'Restores HP on eliminations' },
  chrono: { role: 'Temporal Warden', combat: 'Time-slow distortion field around head' },
  ninja: { role: 'Melee Assassin', combat: 'Dash-slash melee strike · Smoke escape' },
  crystal: { role: 'Juggernaut', combat: '-30% incoming damage · Reflects stray shots' },
  alien: { role: 'Shield Breaker', combat: 'Acid burst melts enemy energy shields' },
  angel: { role: 'Guardian', combat: 'Deflection shield · Out-of-combat HP regen' },
  devil: { role: 'Berserker', combat: 'Damage scales per kill · Hellfire ring burst' },
  blackhole: { role: 'Singularity', combat: 'Gravitational vortex pulls pickups & rivals' },
  robot: { role: 'Heavy Titan', combat: 'Overclock +75% fire rate · Auto-repair pulses' },
  dragon: { role: 'Armored Wyrm', combat: 'Scale armor mitigation · Flame breath cone' },
  cyber: { role: 'Tactical Recon', combat: 'Decoy projection · High turn agility' },
};

const ARCHETYPE_FILTERS = [
  { id: 'all', label: 'All', avatarId: '' },
  { id: 'angel', label: 'Angel', avatarId: 'angel' },
  { id: 'devil', label: 'Devil', avatarId: 'devil' },
  { id: 'blackhole', label: 'Void', avatarId: 'void' },
  { id: 'robot', label: 'Robot', avatarId: 'robot' },
  { id: 'dragon', label: 'Dragon', avatarId: 'dragon' },
  { id: 'cyber', label: 'Cyber', avatarId: 'cyber' },
  { id: 'phoenix', label: 'Phoenix', avatarId: 'phoenix' },
  { id: 'frost', label: 'Frost', avatarId: 'frost' },
  { id: 'venom', label: 'Venom', avatarId: 'venom' },
  { id: 'storm', label: 'Storm', avatarId: 'storm' },
  { id: 'phantom', label: 'Phantom', avatarId: 'void' },
  { id: 'vampire', label: 'Vampire', avatarId: 'vampire' },
  { id: 'chrono', label: 'Chrono', avatarId: 'chrono' },
  { id: 'ninja', label: 'Ninja', avatarId: 'ninja' },
  { id: 'crystal', label: 'Crystal', avatarId: 'crystal' },
  { id: 'alien', label: 'Alien', avatarId: 'alien' },
];

export const SkinShopModal: React.FC<SkinShopModalProps> = ({
  isOpen,
  onClose,
  coins,
  selectedSkinId,
  unlockedSkinIds,
  selectedDeathEffectId,
  unlockedDeathEffectIds,
  selectedEmoteId = 'target',
  onSelectSkin,
  onBuySkin,
  onSelectDeathEffect,
  onBuyDeathEffect,
  onSelectEmote,
  onOpenCrate,
  initialTab = 'skins',
}) => {
  const [activeTab, setActiveTab] = useState<'skins' | 'death-effects' | 'taunts'>(initialTab);
  const [inspectingSkinId, setInspectingSkinId] = useState<string>(selectedSkinId);
  const [inspectingEffectId, setInspectingEffectId] = useState<DeathEffectType>(selectedDeathEffectId);
  const [testedEmote, setTestedEmote] = useState<EmoteType | null>(null);
  const [archetypeFilter, setArchetypeFilter] = useState<string>('all');
  const [rarityFilter, setRarityFilter] = useState<string>('all');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  const playTauntAudio = (emoteId: EmoteType) => {
    if (emoteId === 'target') playAbilitySound('robot');
    else if (emoteId === 'gg') playCashSound();
    else if (emoteId === 'overload') playAbilitySound('storm');
    else if (emoteId === 'fire') playAbilitySound('devil');
    else if (emoteId === 'shield') playShieldDeflectSound();
    else if (emoteId === 'dust') playAbilitySound('phoenix');
    else playRetroButtonClick();
  };

  const handleTestTaunt = (emoteId: EmoteType) => {
    setTestedEmote(emoteId);
    playTauntAudio(emoteId);
    setTimeout(() => {
      setTestedEmote((prev) => (prev === emoteId ? null : prev));
    }, 2200);
  };

  const inspectingSkin = getSkinById(inspectingSkinId);
  const isSkinUnlocked = unlockedSkinIds.includes(inspectingSkin.id);
  const isSkinEquipped = selectedSkinId === inspectingSkin.id;
  const canAffordSkin = coins >= inspectingSkin.price;
  const inspectingSkinRarity = RARITY_CONFIG[inspectingSkin.rarity || 'common'];

  const inspectingEffect = getDeathEffectById(inspectingEffectId);
  const isEffectUnlocked = unlockedDeathEffectIds.includes(inspectingEffect.id);
  const isEffectEquipped = selectedDeathEffectId === inspectingEffect.id;
  const canAffordEffect = coins >= inspectingEffect.price;

  const filteredSkins = SKINS.filter((s) => {
    if (archetypeFilter !== 'all' && s.archetype !== archetypeFilter) return false;
    if (rarityFilter !== 'all' && s.rarity !== rarityFilter) return false;
    return true;
  });

  return (
    <ModalShell
      id="skin-shop-modal"
      title="Armory"
      subtitle="Chassis skins, elimination effects, and arena callouts"
      icon={<ShoppingBag className="w-5 h-5" />}
      maxWidthClass="max-w-5xl"
      onClose={onClose}
      headerRight={
        <div className="flex items-center gap-2 shrink-0">
          {onOpenCrate && (
            <button
              type="button"
              onClick={() => {
                playRetroButtonClick();
                onOpenCrate();
              }}
              className="hidden sm:inline-flex ob-btn ob-btn-secondary !min-h-[36px] !px-3 text-xs border-[#F5A623]/45 text-[#F5A623]"
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span>Crates ($1,000)</span>
            </button>
          )}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#141921] border border-[#F5A623]/40 font-num text-xs sm:text-sm font-bold text-[#F5A623]">
            <Coins className="w-3.5 h-3.5 shrink-0" />
            <span>${coins.toLocaleString()}</span>
          </div>
        </div>
      }
    >
      {/* Unified Tab Bar */}
      <div className="flex items-center gap-2 px-4 sm:px-5 py-2.5 border-b border-[#28313E] bg-[#0F1319] ob-scroll-x shrink-0">
        <button
          type="button"
          onClick={() => {
            playRetroButtonClick();
            setActiveTab('skins');
          }}
          className={`ob-btn !min-h-[36px] !px-3.5 text-xs shrink-0 ${
            activeTab === 'skins' ? 'ob-btn-primary' : 'ob-btn-ghost'
          }`}
        >
          <Shield className="w-3.5 h-3.5 shrink-0" />
          <span>Chassis ({unlockedSkinIds.length}/{SKINS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playRetroButtonClick();
            setActiveTab('death-effects');
          }}
          className={`ob-btn !min-h-[36px] !px-3.5 text-xs shrink-0 ${
            activeTab === 'death-effects' ? 'ob-btn-primary' : 'ob-btn-ghost'
          }`}
        >
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span>Effects ({unlockedDeathEffectIds.length}/{DEATH_EFFECTS.length})</span>
        </button>

        <button
          type="button"
          id="tab-shop-taunts"
          onClick={() => {
            playRetroButtonClick();
            setActiveTab('taunts');
          }}
          className={`ob-btn !min-h-[36px] !px-3.5 text-xs shrink-0 ${
            activeTab === 'taunts' ? 'ob-btn-primary' : 'ob-btn-ghost'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
          <span>Taunts ({EMOTES.length})</span>
        </button>

        {onOpenCrate && (
          <button
            type="button"
            onClick={() => {
              playRetroButtonClick();
              onOpenCrate();
            }}
            className="sm:hidden ob-btn ob-btn-secondary !min-h-[36px] !px-3 text-xs border-[#F5A623]/45 text-[#F5A623] ml-auto shrink-0"
          >
            <Package className="w-3.5 h-3.5 shrink-0" />
            <span>Crates</span>
          </button>
        )}
      </div>

      {/* TAB 1: CHASSIS SKINS */}
      {activeTab === 'skins' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Filters Bar */}
          <div className="px-4 sm:px-5 pt-3 pb-2.5 border-b border-[#222A36] bg-[#0F1319]/60 space-y-2 shrink-0">
            <div className="flex items-center gap-1.5 ob-scroll-x">
              <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3] shrink-0 mr-1">
                CLASS
              </span>
              {ARCHETYPE_FILTERS.map((f) => {
                const active = archetypeFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      playRetroButtonClick();
                      setArchetypeFilter(f.id);
                    }}
                    className={`h-8 px-2.5 rounded-lg border font-display text-xs font-bold uppercase tracking-wide whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F5A623] text-[#0B0F13] border-[#FFCA66]'
                        : 'bg-[#141921] text-[#98A3B3] border-[#28313E] hover:text-[#F1F3F5]'
                    }`}
                  >
                    {f.avatarId ? (
                      <SnakeAvatar
                        avatarId={f.avatarId}
                        size={18}
                        showBorder={false}
                        showBadge={false}
                        showGlow={false}
                        rounded="full"
                      />
                    ) : null}
                    <span>{f.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 ob-scroll-x">
              <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3] shrink-0 mr-1">
                TIER
              </span>
              {[
                { id: 'all', label: 'All Tiers', color: '#F5A623' },
                { id: 'common', label: 'Common', color: RARITY_CONFIG.common.color },
                { id: 'uncommon', label: 'Uncommon', color: RARITY_CONFIG.uncommon.color },
                { id: 'epic', label: 'Epic', color: RARITY_CONFIG.epic.color },
                { id: 'legendary', label: 'Legendary', color: RARITY_CONFIG.legendary.color },
                { id: 'mythic', label: 'Mythic', color: RARITY_CONFIG.mythic.color },
                { id: 'secret', label: 'Classified', color: RARITY_CONFIG.secret.color },
              ].map((r) => {
                const active = rarityFilter === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      playRetroButtonClick();
                      setRarityFilter(r.id);
                    }}
                    className={`h-7 px-2.5 rounded-md border font-num text-[11px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B222C] text-[#F1F3F5]'
                        : 'bg-[#0E1218] text-[#98A3B3] border-[#222A36] hover:text-[#F1F3F5]'
                    }`}
                    style={active ? { borderColor: r.color, color: r.color } : undefined}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid + Inspector */}
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-4 p-4 sm:p-5 overflow-hidden">
            {/* Skins List */}
            <div className="md:col-span-7 grid grid-cols-1 xs:grid-cols-2 gap-2.5 ob-scroll scrollbar-thin pr-1 content-start">
              {filteredSkins.map((skin) => {
                const unlocked = unlockedSkinIds.includes(skin.id);
                const isCurrent = inspectingSkinId === skin.id;
                const equipped = selectedSkinId === skin.id;
                const rConfig = RARITY_CONFIG[skin.rarity || 'common'];

                return (
                  <button
                    key={skin.id}
                    id={`skin-item-${skin.id}`}
                    type="button"
                    onClick={() => {
                      playRetroButtonClick();
                      setInspectingSkinId(skin.id);
                    }}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-2 transition-colors min-w-0 cursor-pointer ${
                      isCurrent
                        ? 'bg-[#1B222C] border-[#F5A623]'
                        : 'bg-[#141921] border-[#28313E] hover:border-[#3B4758]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <span
                        className="font-display text-sm font-extrabold uppercase tracking-wide truncate flex-1 min-w-0"
                        style={{ color: isCurrent ? '#F1F3F5' : rConfig.color }}
                      >
                        {skin.name}
                      </span>
                      {equipped ? (
                        <span className="px-1.5 py-0.5 rounded bg-[#22C55E]/20 border border-[#22C55E]/45 text-[#22C55E] font-num text-[10px] font-bold shrink-0">
                          ACTIVE
                        </span>
                      ) : unlocked ? (
                        <span className="text-[#22C55E] font-num text-[10px] font-bold inline-flex items-center gap-0.5 shrink-0">
                          <Check className="w-3 h-3" /> OWNED
                        </span>
                      ) : (
                        <span className="text-[#F5A623] font-num text-[11px] font-bold inline-flex items-center gap-0.5 shrink-0">
                          <Lock className="w-3 h-3" /> ${skin.price.toLocaleString()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                          style={{ backgroundColor: skin.primaryColor }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                          style={{ backgroundColor: skin.secondaryColor }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                          style={{ backgroundColor: skin.accentColor }}
                        />
                      </div>

                      <div className="flex items-center gap-1 min-w-0">
                        <span
                          className="font-num text-[10px] font-bold uppercase px-1.5 py-0.5 rounded truncate"
                          style={{
                            backgroundColor: `${rConfig.color}18`,
                            color: rConfig.color,
                          }}
                        >
                          {rConfig.label}
                        </span>
                        {skin.crateExclusive && (
                          <span className="font-num text-[9px] font-bold uppercase text-[#F5A623] shrink-0">
                            CRATE
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop Inspector */}
            <div className="hidden md:flex md:col-span-5 flex-col justify-between ob-panel-inset p-4 gap-3 overflow-y-auto">
              <div className="space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className="font-display text-lg font-extrabold uppercase tracking-wide leading-tight"
                      style={{ color: inspectingSkinRarity.color }}
                    >
                      {inspectingSkin.name}
                    </h3>
                    <span
                      className="px-2 py-0.5 rounded font-num text-[10px] font-bold uppercase border shrink-0"
                      style={{
                        backgroundColor: `${inspectingSkinRarity.color}18`,
                        color: inspectingSkinRarity.color,
                        borderColor: `${inspectingSkinRarity.color}50`,
                      }}
                    >
                      {inspectingSkinRarity.label}
                    </span>
                  </div>
                  <p className="text-xs text-[#98A3B3] mt-1 leading-relaxed">
                    {inspectingSkin.description}
                  </p>
                </div>

                {ARCHETYPE_TRAITS[inspectingSkin.archetype || 'cyber'] && (
                  <div className="p-2.5 rounded-lg bg-[#141921] border border-[#28313E]">
                    <span className="font-num text-[10px] font-bold uppercase text-[#F5A623] block">
                      {ARCHETYPE_TRAITS[inspectingSkin.archetype || 'cyber'].role}
                    </span>
                    <span className="text-xs text-[#D1D7E0] mt-0.5 block">
                      {ARCHETYPE_TRAITS[inspectingSkin.archetype || 'cyber'].combat}
                    </span>
                  </div>
                )}

                <SnakePreviewCanvas skin={inspectingSkin} width={300} height={136} />
              </div>

              <div className="pt-3 border-t border-[#222A36] space-y-2 shrink-0">
                {isSkinEquipped ? (
                  <button
                    disabled
                    className="ob-btn ob-btn-ghost w-full !min-h-[42px] text-xs"
                  >
                    <Check className="w-4 h-4 text-[#22C55E]" />
                    <span>Currently Equipped</span>
                  </button>
                ) : isSkinUnlocked ? (
                  <button
                    id="btn-equip-skin"
                    type="button"
                    onClick={() => {
                      playRetroButtonClick();
                      onSelectSkin(inspectingSkin.id);
                    }}
                    className="ob-btn ob-btn-primary w-full !min-h-[42px] text-xs"
                  >
                    Equip Chassis
                  </button>
                ) : (
                  <>
                    <button
                      id="btn-buy-skin"
                      type="button"
                      disabled={!canAffordSkin}
                      onClick={() => onBuySkin(inspectingSkin)}
                      className={`ob-btn w-full !min-h-[42px] text-xs ${
                        canAffordSkin ? 'ob-btn-primary' : 'ob-btn-secondary'
                      }`}
                    >
                      <Coins className="w-4 h-4 shrink-0" />
                      <span>Unlock — ${inspectingSkin.price.toLocaleString()}</span>
                    </button>
                    {onOpenCrate && (
                      <button
                        type="button"
                        onClick={onOpenCrate}
                        className="ob-btn ob-btn-secondary w-full !min-h-[38px] text-xs text-[#F5A623] border-[#F5A623]/40"
                      >
                        <Package className="w-3.5 h-3.5 shrink-0" />
                        <span>Roll Supply Crate ($1,000)</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Sticky Action Bar */}
          <div className="md:hidden px-4 py-2.5 border-t border-[#28313E] bg-[#0F1319] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span
                className="w-8 h-8 rounded-lg border-2 shrink-0"
                style={{
                  backgroundColor: inspectingSkin.primaryColor,
                  borderColor: inspectingSkin.accentColor,
                }}
              />
              <div className="min-w-0">
                <span
                  className="font-display text-sm font-extrabold uppercase block truncate leading-tight"
                  style={{ color: inspectingSkinRarity.color }}
                >
                  {inspectingSkin.name}
                </span>
                <span className="font-num text-[10px] text-[#98A3B3] uppercase block">
                  {inspectingSkin.archetype}
                </span>
              </div>
            </div>

            <div className="shrink-0">
              {isSkinEquipped ? (
                <span className="px-3 py-1.5 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-display text-xs font-extrabold uppercase">
                  Active
                </span>
              ) : isSkinUnlocked ? (
                <button
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    onSelectSkin(inspectingSkin.id);
                  }}
                  className="ob-btn ob-btn-primary !min-h-[38px] !px-4 text-xs"
                >
                  Equip
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAffordSkin}
                  onClick={() => onBuySkin(inspectingSkin)}
                  className={`ob-btn !min-h-[38px] !px-3.5 text-xs ${
                    canAffordSkin ? 'ob-btn-primary' : 'ob-btn-secondary'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5 shrink-0" />
                  <span>${inspectingSkin.price.toLocaleString()}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DEATH EFFECTS */}
      {activeTab === 'death-effects' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-4 p-4 sm:p-5 overflow-hidden">
            <div className="md:col-span-7 grid grid-cols-1 xs:grid-cols-2 gap-2.5 ob-scroll scrollbar-thin pr-1 content-start">
              {DEATH_EFFECTS.map((effect) => {
                const unlocked = unlockedDeathEffectIds.includes(effect.id);
                const isCurrent = inspectingEffectId === effect.id;
                const equipped = selectedDeathEffectId === effect.id;

                return (
                  <button
                    key={effect.id}
                    id={`effect-item-${effect.id}`}
                    type="button"
                    onClick={() => {
                      playRetroButtonClick();
                      setInspectingEffectId(effect.id);
                    }}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-2 transition-colors min-w-0 cursor-pointer ${
                      isCurrent
                        ? 'bg-[#1B222C] border-[#F5A623]'
                        : 'bg-[#141921] border-[#28313E] hover:border-[#3B4758]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <span className="font-display text-sm font-extrabold uppercase text-[#F1F3F5] truncate">
                        {effect.name}
                      </span>
                      {equipped ? (
                        <span className="px-1.5 py-0.5 rounded bg-[#22C55E]/20 border border-[#22C55E]/45 text-[#22C55E] font-num text-[10px] font-bold shrink-0">
                          ACTIVE
                        </span>
                      ) : unlocked ? (
                        <span className="text-[#22C55E] font-num text-[10px] font-bold shrink-0">
                          OWNED
                        </span>
                      ) : (
                        <span className="text-[#F5A623] font-num text-[11px] font-bold shrink-0">
                          ${effect.price}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20"
                          style={{ backgroundColor: effect.primaryColor }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20"
                          style={{ backgroundColor: effect.secondaryColor }}
                        />
                      </div>
                      <span className="font-num text-[10px] uppercase text-[#98A3B3]">
                        {effect.badge}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex md:col-span-5 flex-col justify-between ob-panel-inset p-4 gap-3">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-extrabold uppercase text-[#F1F3F5]">
                      {inspectingEffect.name}
                    </h3>
                    <p className="text-xs text-[#98A3B3] mt-0.5">{inspectingEffect.description}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#141921] border border-[#28313E] font-num text-[10px] font-bold uppercase text-[#F5A623] shrink-0">
                    {inspectingEffect.badge}
                  </span>
                </div>

                <div className="flex justify-center">
                  <DeathEffectPreviewCanvas effect={inspectingEffect} />
                </div>
              </div>

              <div className="pt-3 border-t border-[#222A36]">
                {isEffectEquipped ? (
                  <button disabled className="ob-btn ob-btn-ghost w-full !min-h-[42px] text-xs">
                    <Check className="w-4 h-4 text-[#22C55E]" />
                    <span>Currently Equipped</span>
                  </button>
                ) : isEffectUnlocked ? (
                  <button
                    id="btn-equip-death-effect"
                    type="button"
                    onClick={() => onSelectDeathEffect(inspectingEffect.id)}
                    className="ob-btn ob-btn-primary w-full !min-h-[42px] text-xs"
                  >
                    <Zap className="w-4 h-4 shrink-0" />
                    <span>Equip Effect</span>
                  </button>
                ) : (
                  <button
                    id="btn-buy-death-effect"
                    type="button"
                    disabled={!canAffordEffect}
                    onClick={() => onBuyDeathEffect(inspectingEffect)}
                    className={`ob-btn w-full !min-h-[42px] text-xs ${
                      canAffordEffect ? 'ob-btn-primary' : 'ob-btn-secondary'
                    }`}
                  >
                    <Coins className="w-4 h-4 shrink-0" />
                    <span>Unlock — ${inspectingEffect.price}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Sticky Bar */}
          <div className="md:hidden px-4 py-2.5 border-t border-[#28313E] bg-[#0F1319] flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <span className="font-display text-sm font-extrabold uppercase text-[#F1F3F5] block truncate">
                {inspectingEffect.name}
              </span>
              <span className="font-num text-[10px] text-[#98A3B3] uppercase">
                {inspectingEffect.badge}
              </span>
            </div>
            <div className="shrink-0">
              {isEffectEquipped ? (
                <span className="px-3 py-1.5 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-display text-xs font-extrabold uppercase">
                  Active
                </span>
              ) : isEffectUnlocked ? (
                <button
                  type="button"
                  onClick={() => onSelectDeathEffect(inspectingEffect.id)}
                  className="ob-btn ob-btn-primary !min-h-[38px] !px-4 text-xs"
                >
                  Equip
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAffordEffect}
                  onClick={() => onBuyDeathEffect(inspectingEffect)}
                  className={`ob-btn !min-h-[38px] !px-3.5 text-xs ${
                    canAffordEffect ? 'ob-btn-primary' : 'ob-btn-secondary'
                  }`}
                >
                  ${inspectingEffect.price}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COMBAT TAUNTS */}
      {activeTab === 'taunts' && (
        <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-5 gap-3 overflow-hidden">
          <div className="ob-panel-inset px-4 py-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <span className="font-display text-sm font-extrabold uppercase text-[#F1F3F5] block">
                Arena Radio Callouts
              </span>
              <span className="text-xs text-[#98A3B3]">
                Trigger live during battle via the Taunts bar or keys 1–6
              </span>
            </div>
            {testedEmote && (
              <span className="px-2.5 py-1 rounded-md bg-[#F5A623]/15 border border-[#F5A623]/55 font-display text-xs font-extrabold uppercase text-[#F5A623]">
                {getEmoteById(testedEmote).label}
              </span>
            )}
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 ob-scroll scrollbar-thin pr-1 content-start">
            {EMOTES.map((emote, idx) => {
              const isEquipped = selectedEmoteId === emote.id;
              return (
                <div
                  key={emote.id}
                  onClick={() => handleTestTaunt(emote.id)}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 cursor-pointer transition-colors ${
                    isEquipped
                      ? 'border-[#F5A623] bg-[#1D1810]'
                      : 'border-[#28313E] bg-[#141921] hover:border-[#3B4758]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-extrabold uppercase text-[#F1F3F5] truncate">
                      {emote.label}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#0B0F13] border border-[#28313E] font-num text-[10px] font-bold text-[#98A3B3] shrink-0">
                      [{idx + 1}]
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222A36]">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTestTaunt(emote.id);
                      }}
                      className="ob-btn ob-btn-ghost !min-h-[32px] !px-2.5 text-[11px]"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#F5A623]" />
                      <span>Test</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTestTaunt(emote.id);
                        onSelectEmote?.(emote.id);
                      }}
                      className={`ob-btn !min-h-[32px] !px-3 text-[11px] ${
                        isEquipped ? 'ob-btn-primary' : 'ob-btn-secondary'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Primary</span>
                        </>
                      ) : (
                        <>
                          <Radio className="w-3.5 h-3.5" />
                          <span>Equip</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ModalShell>
  );
};
