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
  phoenix: { role: 'Burst survivor', combat: 'Fire trail burns chasers · 1x explosive rebirth' },
  frost: { role: 'Crowd control', combat: 'Ice trail slows enemies · Shots stack freeze' },
  venom: { role: 'Damage over time', combat: 'Toxic trail · Shots inflict corrosion' },
  storm: { role: 'Chain assault', combat: 'Arc lightning shots · Boost shocks nearby snakes' },
  phantom: { role: 'Infiltrator', combat: 'Phase-shift passes cleanly through obstacles' },
  vampire: { role: 'Drain tank', combat: 'Restores HP on eliminations' },
  chrono: { role: 'Temporal warden', combat: 'Time-slow distortion field around head' },
  ninja: { role: 'Melee assassin', combat: 'Dash-slash melee strike · Smoke escape' },
  crystal: { role: 'Juggernaut', combat: '-30% incoming damage · Reflects stray shots' },
  alien: { role: 'Shield breaker', combat: 'Acid burst melts enemy energy shields' },
  angel: { role: 'Guardian', combat: 'Deflection shield · Out-of-combat HP regen' },
  devil: { role: 'Berserker', combat: 'Damage scales per kill · Hellfire ring burst' },
  blackhole: { role: 'Singularity', combat: 'Gravitational vortex pulls pickups & rivals' },
  robot: { role: 'Heavy titan', combat: 'Overclock +75% fire rate · Auto-repair pulses' },
  dragon: { role: 'Armored wyrm', combat: 'Scale armor mitigation · Flame breath cone' },
  cyber: { role: 'Tactical recon', combat: 'Decoy projection · High turn agility' },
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
  { id: 'phantom', label: 'Phantom', avatarId: 'phantom' },
  { id: 'vampire', label: 'Vampire', avatarId: 'vampire' },
  { id: 'chrono', label: 'Chrono', avatarId: 'chrono' },
  { id: 'ninja', label: 'Ninja', avatarId: 'ninja' },
  { id: 'crystal', label: 'Crystal', avatarId: 'crystal' },
  { id: 'alien', label: 'Alien', avatarId: 'alien' },
];

function getAvatarIdForArchetype(archetype?: string): string {
  if (!archetype) return 'cyber';
  return archetype === 'blackhole' ? 'void' : archetype;
}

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

  useEffect(() => {
    if (isOpen) {
      setInspectingSkinId(selectedSkinId);
      setInspectingEffectId(selectedDeathEffectId);
    }
  }, [isOpen, selectedSkinId, selectedDeathEffectId]);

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
      icon={<ShoppingBag className="w-4 h-4" strokeWidth={1.75} />}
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
              className="hidden sm:inline-flex ob-btn ob-btn-secondary !h-8 !px-3 text-xs"
            >
              <Package className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
              <span>Crates ($1,000)</span>
            </button>
          )}
          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-[#19202B] border border-[rgba(232,238,246,0.08)] font-num text-xs font-medium text-[#E8A32A]">
            <Coins className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>${coins.toLocaleString()}</span>
          </div>
        </div>
      }
    >
      {/* Unified Tab Bar */}
      <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2 border-b border-[rgba(232,238,246,0.08)] bg-[#0E1219] ob-scroll-x shrink-0">
        <button
          type="button"
          onClick={() => {
            playRetroButtonClick();
            setActiveTab('skins');
          }}
          className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer ${
            activeTab === 'skins'
              ? 'bg-[#19202B] text-[#EEF2F7] border border-[rgba(232,238,246,0.16)]'
              : 'text-[#99A4B3] border border-transparent hover:text-[#EEF2F7]'
          }`}
        >
          <Shield className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>Chassis</span>
          <span className="font-num text-[11px] text-[#6B7687]">
            {unlockedSkinIds.length}/{SKINS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            playRetroButtonClick();
            setActiveTab('death-effects');
          }}
          className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer ${
            activeTab === 'death-effects'
              ? 'bg-[#19202B] text-[#EEF2F7] border border-[rgba(232,238,246,0.16)]'
              : 'text-[#99A4B3] border border-transparent hover:text-[#EEF2F7]'
          }`}
        >
          <Flame className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>Effects</span>
          <span className="font-num text-[11px] text-[#6B7687]">
            {unlockedDeathEffectIds.length}/{DEATH_EFFECTS.length}
          </span>
        </button>

        <button
          type="button"
          id="tab-shop-taunts"
          onClick={() => {
            playRetroButtonClick();
            setActiveTab('taunts');
          }}
          className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer ${
            activeTab === 'taunts'
              ? 'bg-[#19202B] text-[#EEF2F7] border border-[rgba(232,238,246,0.16)]'
              : 'text-[#99A4B3] border border-transparent hover:text-[#EEF2F7]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>Taunts</span>
          <span className="font-num text-[11px] text-[#6B7687]">{EMOTES.length}</span>
        </button>

        {onOpenCrate && (
          <button
            type="button"
            onClick={() => {
              playRetroButtonClick();
              onOpenCrate();
            }}
            className="sm:hidden ob-btn ob-btn-secondary !h-8 !px-3 text-xs ml-auto shrink-0"
          >
            <Package className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
            <span>Crates</span>
          </button>
        )}
      </div>

      {/* TAB 1: CHASSIS SKINS */}
      {activeTab === 'skins' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Filters Bar */}
          <div className="px-4 sm:px-5 py-2.5 border-b border-[rgba(232,238,246,0.08)] bg-[#0A0D12]/60 space-y-2 shrink-0">
            <div className="flex items-center gap-1.5 ob-scroll-x">
              <span className="text-[11px] font-medium text-[#6B7687] shrink-0 mr-1">
                Class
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
                    className={`h-8 px-2.5 rounded-md border text-xs font-medium whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#19202B] text-[#EEF2F7] border-[#E8A32A]/60'
                        : 'bg-[#11161E] text-[#99A4B3] border-[rgba(232,238,246,0.08)] hover:text-[#EEF2F7]'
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
              <span className="text-[11px] font-medium text-[#6B7687] shrink-0 mr-1">
                Tier
              </span>
              {[
                { id: 'all', label: 'All tiers', color: '#E8A32A' },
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
                    className={`h-7 px-2.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#19202B] text-[#EEF2F7]'
                        : 'bg-[#0E1219] text-[#99A4B3] border-[rgba(232,238,246,0.08)] hover:text-[#EEF2F7]'
                    }`}
                    style={active ? { borderColor: `${r.color}88` } : undefined}
                  >
                    {r.id !== 'all' && (
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: r.color }}
                      />
                    )}
                    <span>{r.label}</span>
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
                    className={`relative p-3 pl-3.5 rounded-lg border text-left flex items-center gap-3 transition-colors min-w-0 cursor-pointer overflow-hidden ${
                      isCurrent
                        ? 'bg-[#19202B] border-[#E8A32A]/75'
                        : 'bg-[#11161E] border-[rgba(232,238,246,0.08)] hover:bg-[#19202B]/70 hover:border-[rgba(232,238,246,0.16)]'
                    }`}
                  >
                    {/* Left 3px rarity bar */}
                    <span
                      className="absolute inset-y-0 left-0 w-[3px]"
                      style={{ backgroundColor: rConfig.color }}
                      aria-hidden="true"
                    />

                    {/* Real 3D Snake Head Portrait */}
                    <div className="shrink-0">
                      <SnakeAvatar
                        avatarId={getAvatarIdForArchetype(skin.archetype)}
                        size={42}
                        showBorder={false}
                        showBadge={false}
                        showGlow={false}
                        rounded="lg"
                        className="bg-[#0A0D12] border border-[rgba(232,238,246,0.08)]"
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <span className="text-sm font-medium text-[#EEF2F7] truncate flex-1 min-w-0 leading-tight">
                          {skin.name}
                        </span>
                        {equipped ? (
                          <span className="text-[11px] font-medium text-[#38B778] shrink-0">
                            Active
                          </span>
                        ) : unlocked ? (
                          <span className="text-[11px] font-medium text-[#99A4B3] inline-flex items-center gap-0.5 shrink-0">
                            <Check className="w-3 h-3 text-[#38B778]" strokeWidth={2} />
                            <span>Owned</span>
                          </span>
                        ) : (
                          <span className="font-num text-xs font-medium text-[#E8A32A] inline-flex items-center gap-1 shrink-0">
                            <Lock className="w-3 h-3 text-[#6B7687]" strokeWidth={1.75} />
                            <span>${skin.price.toLocaleString()}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/15 shrink-0"
                            style={{ backgroundColor: skin.primaryColor }}
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/15 shrink-0"
                            style={{ backgroundColor: skin.secondaryColor }}
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/15 shrink-0"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                        </div>

                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="text-[11px] font-medium truncate"
                            style={{ color: rConfig.color }}
                          >
                            {rConfig.label}
                          </span>
                          {skin.crateExclusive && (
                            <span className="text-[10px] font-medium text-[#E8A32A] shrink-0">
                              · Crate
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}

              {filteredSkins.length === 0 && (
                <div className="col-span-full py-12 text-center text-sm text-[#6B7687]">
                  No chassis match the current filters.
                </div>
              )}
            </div>

            {/* Desktop Inspector */}
            <div className="hidden md:flex md:col-span-5 flex-col justify-between ob-panel-inset p-4 gap-4 overflow-y-auto">
              <div className="space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#EEF2F7] leading-tight">
                      {inspectingSkin.name}
                    </h3>
                    <span
                      className="text-xs font-medium shrink-0"
                      style={{ color: inspectingSkinRarity.color }}
                    >
                      {inspectingSkinRarity.label}
                    </span>
                  </div>
                  <p className="text-xs text-[#99A4B3] mt-1 leading-relaxed">
                    {inspectingSkin.description}
                  </p>
                </div>

                {ARCHETYPE_TRAITS[inspectingSkin.archetype || 'cyber'] && (
                  <div className="p-3 rounded-lg bg-[#11161E] border border-[rgba(232,238,246,0.08)]">
                    <span className="text-xs font-medium text-[#E8A32A] block">
                      {ARCHETYPE_TRAITS[inspectingSkin.archetype || 'cyber'].role}
                    </span>
                    <span className="text-xs text-[#99A4B3] mt-0.5 block leading-relaxed">
                      {ARCHETYPE_TRAITS[inspectingSkin.archetype || 'cyber'].combat}
                    </span>
                  </div>
                )}

                <SnakePreviewCanvas skin={inspectingSkin} width={300} height={136} />
              </div>

              <div className="pt-3 border-t border-[rgba(232,238,246,0.08)] space-y-2 shrink-0">
                {isSkinEquipped ? (
                  <button
                    disabled
                    className="ob-btn ob-btn-ghost w-full !h-10 text-sm"
                  >
                    <Check className="w-4 h-4 text-[#38B778]" strokeWidth={2} />
                    <span>Equipped</span>
                  </button>
                ) : isSkinUnlocked ? (
                  <button
                    id="btn-equip-skin"
                    type="button"
                    onClick={() => {
                      playRetroButtonClick();
                      onSelectSkin(inspectingSkin.id);
                    }}
                    className="ob-btn ob-btn-primary chamfer-sm w-full !h-10 text-sm"
                  >
                    Equip chassis
                  </button>
                ) : (
                  <>
                    <button
                      id="btn-buy-skin"
                      type="button"
                      disabled={!canAffordSkin}
                      onClick={() => onBuySkin(inspectingSkin)}
                      className={`ob-btn w-full !h-10 text-sm ${
                        canAffordSkin ? 'ob-btn-primary chamfer-sm' : 'ob-btn-secondary'
                      }`}
                    >
                      <Coins className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                      <span>Unlock for ${inspectingSkin.price.toLocaleString()}</span>
                    </button>
                    {onOpenCrate && (
                      <button
                        type="button"
                        onClick={onOpenCrate}
                        className="ob-btn ob-btn-secondary w-full !h-9 text-xs"
                      >
                        <Package className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                        <span>Open supply crate ($1,000)</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Sticky Action Bar */}
          <div className="md:hidden px-4 py-2.5 border-t border-[rgba(232,238,246,0.08)] bg-[#0E1219] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <SnakeAvatar
                avatarId={getAvatarIdForArchetype(inspectingSkin.archetype)}
                size={36}
                showBorder={false}
                showBadge={false}
                showGlow={false}
                rounded="lg"
                className="bg-[#0A0D12] border border-[rgba(232,238,246,0.08)] shrink-0"
              />
              <div className="min-w-0">
                <span className="text-sm font-medium text-[#EEF2F7] block truncate leading-tight">
                  {inspectingSkin.name}
                </span>
                <span
                  className="text-xs font-medium block truncate"
                  style={{ color: inspectingSkinRarity.color }}
                >
                  {inspectingSkinRarity.label}
                </span>
              </div>
            </div>

            <div className="shrink-0">
              {isSkinEquipped ? (
                <span className="px-3 py-1.5 rounded-md bg-[#38B778]/12 border border-[#38B778]/35 text-[#38B778] text-xs font-medium">
                  Active
                </span>
              ) : isSkinUnlocked ? (
                <button
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    onSelectSkin(inspectingSkin.id);
                  }}
                  className="ob-btn ob-btn-primary chamfer-sm !h-9 !px-4 text-xs"
                >
                  Equip
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAffordSkin}
                  onClick={() => onBuySkin(inspectingSkin)}
                  className={`ob-btn !h-9 !px-3.5 text-xs ${
                    canAffordSkin ? 'ob-btn-primary chamfer-sm' : 'ob-btn-secondary'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span className="font-num">${inspectingSkin.price.toLocaleString()}</span>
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
                    className={`relative p-3 pl-3.5 rounded-lg border text-left flex flex-col justify-between gap-2 transition-colors min-w-0 cursor-pointer overflow-hidden ${
                      isCurrent
                        ? 'bg-[#19202B] border-[#E8A32A]/75'
                        : 'bg-[#11161E] border-[rgba(232,238,246,0.08)] hover:bg-[#19202B]/70 hover:border-[rgba(232,238,246,0.16)]'
                    }`}
                  >
                    <span
                      className="absolute inset-y-0 left-0 w-[3px]"
                      style={{ backgroundColor: effect.primaryColor }}
                      aria-hidden="true"
                    />
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <span className="text-sm font-medium text-[#EEF2F7] truncate">
                        {effect.name}
                      </span>
                      {equipped ? (
                        <span className="text-[11px] font-medium text-[#38B778] shrink-0">
                          Active
                        </span>
                      ) : unlocked ? (
                        <span className="text-[11px] font-medium text-[#99A4B3] shrink-0">
                          Owned
                        </span>
                      ) : (
                        <span className="font-num text-xs font-medium text-[#E8A32A] shrink-0">
                          ${effect.price}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/15"
                          style={{ backgroundColor: effect.primaryColor }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/15"
                          style={{ backgroundColor: effect.secondaryColor }}
                        />
                      </div>
                      <span className="text-[11px] text-[#6B7687] truncate">
                        {effect.badge}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex md:col-span-5 flex-col justify-between ob-panel-inset p-4 gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[#EEF2F7]">
                      {inspectingEffect.name}
                    </h3>
                    <p className="text-xs text-[#99A4B3] mt-1 leading-relaxed">
                      {inspectingEffect.description}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#11161E] border border-[rgba(232,238,246,0.08)] text-[11px] font-medium text-[#99A4B3] shrink-0">
                    {inspectingEffect.badge}
                  </span>
                </div>

                <div className="flex justify-center">
                  <DeathEffectPreviewCanvas effect={inspectingEffect} />
                </div>
              </div>

              <div className="pt-3 border-t border-[rgba(232,238,246,0.08)]">
                {isEffectEquipped ? (
                  <button disabled className="ob-btn ob-btn-ghost w-full !h-10 text-sm">
                    <Check className="w-4 h-4 text-[#38B778]" strokeWidth={2} />
                    <span>Equipped</span>
                  </button>
                ) : isEffectUnlocked ? (
                  <button
                    id="btn-equip-death-effect"
                    type="button"
                    onClick={() => onSelectDeathEffect(inspectingEffect.id)}
                    className="ob-btn ob-btn-primary chamfer-sm w-full !h-10 text-sm"
                  >
                    <Zap className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>Equip effect</span>
                  </button>
                ) : (
                  <button
                    id="btn-buy-death-effect"
                    type="button"
                    disabled={!canAffordEffect}
                    onClick={() => onBuyDeathEffect(inspectingEffect)}
                    className={`ob-btn w-full !h-10 text-sm ${
                      canAffordEffect ? 'ob-btn-primary chamfer-sm' : 'ob-btn-secondary'
                    }`}
                  >
                    <Coins className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>Unlock for ${inspectingEffect.price}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Sticky Bar */}
          <div className="md:hidden px-4 py-2.5 border-t border-[rgba(232,238,246,0.08)] bg-[#0E1219] flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <span className="text-sm font-medium text-[#EEF2F7] block truncate">
                {inspectingEffect.name}
              </span>
              <span className="text-xs text-[#6B7687] block truncate">
                {inspectingEffect.badge}
              </span>
            </div>
            <div className="shrink-0">
              {isEffectEquipped ? (
                <span className="px-3 py-1.5 rounded-md bg-[#38B778]/12 border border-[#38B778]/35 text-[#38B778] text-xs font-medium">
                  Active
                </span>
              ) : isEffectUnlocked ? (
                <button
                  type="button"
                  onClick={() => onSelectDeathEffect(inspectingEffect.id)}
                  className="ob-btn ob-btn-primary chamfer-sm !h-9 !px-4 text-xs"
                >
                  Equip
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAffordEffect}
                  onClick={() => onBuyDeathEffect(inspectingEffect)}
                  className={`ob-btn !h-9 !px-3.5 text-xs ${
                    canAffordEffect ? 'ob-btn-primary chamfer-sm' : 'ob-btn-secondary'
                  }`}
                >
                  <span className="font-num">${inspectingEffect.price}</span>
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
              <span className="text-sm font-medium text-[#EEF2F7] block">
                Arena callouts
              </span>
              <span className="text-xs text-[#99A4B3]">
                Trigger in battle from the HUD bar or keys 1–6
              </span>
            </div>
            {testedEmote && (
              <span className="px-2.5 py-1 rounded-md bg-[#19202B] border border-[#E8A32A]/45 text-xs font-medium text-[#E8A32A]">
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
                  className={`relative p-3.5 rounded-lg border flex flex-col justify-between gap-3 cursor-pointer transition-colors overflow-hidden ${
                    isEquipped
                      ? 'border-[#E8A32A]/70 bg-[#19202B]'
                      : 'border-[rgba(232,238,246,0.08)] bg-[#11161E] hover:border-[rgba(232,238,246,0.16)]'
                  }`}
                >
                  {isEquipped && (
                    <span className="absolute inset-y-0 left-0 w-0.5 bg-[#E8A32A]" aria-hidden="true" />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#EEF2F7] truncate">
                      {emote.label}
                    </span>
                    <span className="ui-keycap shrink-0">{idx + 1}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[rgba(232,238,246,0.08)]">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTestTaunt(emote.id);
                      }}
                      className="ob-btn ob-btn-ghost !h-8 !px-2.5 text-xs"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTestTaunt(emote.id);
                        onSelectEmote?.(emote.id);
                      }}
                      className={`ob-btn !h-8 !px-3 text-xs ${
                        isEquipped ? 'ob-btn-primary' : 'ob-btn-secondary'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" strokeWidth={2} />
                          <span>Primary</span>
                        </>
                      ) : (
                        <>
                          <Radio className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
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
