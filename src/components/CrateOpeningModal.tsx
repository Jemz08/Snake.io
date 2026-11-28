import React, { useState, useRef, useEffect } from 'react';
import { SkinDef, SkinRarity } from '../types';
import { SKINS, RARITY_CONFIG, rollSkinFromCrate } from '../utils/skins';
import { SnakePreviewCanvas } from './SnakePreviewCanvas';
import { SnakeAvatar } from './SnakeAvatar';
import { ModalShell } from './ui/OrdnancePrimitives';
import { GAME_ART } from '../utils/uiAssets';
import { playCrateTickSound, playCrateWinSound, playRetroButtonClick } from '../utils/audio';
import {
  X,
  Coins,
  RotateCcw,
  Check,
  Info,
  Zap,
  Award,
} from 'lucide-react';

interface CrateOpeningModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins: number;
  unlockedSkinIds: string[];
  selectedSkinId: string;
  onUnlockSkin: (skinId: string, cashbackCoins?: number) => void;
  onEquipSkin: (skinId: string) => void;
  onDeductCoins: (amount: number) => boolean;
}

const CRATE_PRICE = 1000;
const REEL_CARD_WIDTH = 120;
const REEL_CARD_GAP = 10;
const TOTAL_CARD_STRIDE = REEL_CARD_WIDTH + REEL_CARD_GAP;
const REEL_TOTAL_ITEMS = 50;
const WINNER_INDEX = 40;

function getAvatarIdForSkin(skin: SkinDef): string {
  if (!skin.archetype) return 'cyber';
  return skin.archetype === 'blackhole' ? 'void' : skin.archetype;
}

export const CrateOpeningModal: React.FC<CrateOpeningModalProps> = ({
  isOpen,
  onClose,
  coins,
  unlockedSkinIds,
  selectedSkinId,
  onUnlockSkin,
  onEquipSkin,
  onDeductCoins,
}) => {
  const [isRolling, setIsRolling] = useState(false);
  const [fastRoll, setFastRoll] = useState(false);
  const [showOddsModal, setShowOddsModal] = useState(false);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [reelItems, setReelItems] = useState<SkinDef[]>([]);
  const [winnerSkin, setWinnerSkin] = useState<SkinDef | null>(null);
  const [showWinReveal, setShowWinReveal] = useState(false);
  const [duplicateCashback, setDuplicateCashback] = useState<number | null>(null);

  const reelContainerRef = useRef<HTMLDivElement>(null);
  const reelTrackRef = useRef<HTMLDivElement>(null);
  const lastTickCardRef = useRef<number>(-1);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen && reelItems.length === 0) {
      const initial: SkinDef[] = [];
      for (let i = 0; i < REEL_TOTAL_ITEMS; i++) {
        initial.push(rollSkinFromCrate().skin);
      }
      setReelItems(initial);
    }
    if (!isOpen) {
      setShowWinReveal(false);
      setIsRolling(false);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    }
  }, [isOpen, reelItems.length]);

  const handleRollComplete = (winner: SkinDef) => {
    setIsRolling(false);
    setShowWinReveal(true);
    const rarity = winner.rarity || 'common';
    playCrateWinSound(rarity);

    if (unlockedSkinIds.includes(winner.id)) {
      const cashback = RARITY_CONFIG[rarity].cashback;
      setDuplicateCashback(cashback);
      onUnlockSkin(winner.id, cashback);
    } else {
      setDuplicateCashback(null);
      onUnlockSkin(winner.id);
    }
  };

  const handleStartRoll = () => {
    if (isRolling || coins < CRATE_PRICE) return;
    if (!onDeductCoins(CRATE_PRICE)) return;

    setIsRolling(true);
    setShowWinReveal(false);
    setDuplicateCashback(null);

    const { skin: winner } = rollSkinFromCrate();
    setWinnerSkin(winner);

    const newItems: SkinDef[] = [];
    for (let i = 0; i < REEL_TOTAL_ITEMS; i++) {
      newItems.push(i === WINNER_INDEX ? winner : rollSkinFromCrate().skin);
    }
    setReelItems(newItems);
    lastTickCardRef.current = -1;

    if (fastRoll) {
      handleRollComplete(winner);
      return;
    }

    const container = reelContainerRef.current;
    const track = reelTrackRef.current;
    if (!container || !track) {
      handleRollComplete(winner);
      return;
    }

    const viewportWidth = container.clientWidth;
    const centerOffset = viewportWidth / 2;
    const randomCardJitter = (Math.random() - 0.5) * 40;
    const targetTranslateX =
      WINNER_INDEX * TOTAL_CARD_STRIDE + REEL_CARD_WIDTH / 2 - centerOffset + randomCardJitter;

    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
    void track.offsetHeight;

    const startTime = performance.now();
    const duration = 4400;

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 4.2);
      const currentX = targetTranslateX * easeOut;

      track.style.transform = `translateX(-${currentX}px)`;

      const currentCenterCard = Math.floor((currentX + centerOffset) / TOTAL_CARD_STRIDE);
      if (currentCenterCard !== lastTickCardRef.current && currentCenterCard >= 0) {
        lastTickCardRef.current = currentCenterCard;
        playCrateTickSound();
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        handleRollComplete(winner);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  };

  if (!isOpen) return null;

  return (
    <ModalShell
      id="crate-opening-modal"
      title="Supply crate"
      subtitle={`${SKINS.length} chassis across 6 tiers · duplicate cashback`}
      icon={
        <img
          src={GAME_ART.crate}
          alt=""
          className="w-full h-full object-cover"
        />
      }
      maxWidthClass="max-w-4xl"
      closeDisabled={isRolling}
      onClose={onClose}
      headerRight={
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-[#19202B] border border-[rgba(232,238,246,0.08)] font-num text-xs font-medium text-[#E8A32A]">
            <Coins className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>${coins.toLocaleString()}</span>
          </div>
          <button
            id="btn-crate-odds"
            type="button"
            onClick={() => {
              playRetroButtonClick();
              setShowOddsModal(true);
            }}
            aria-label="Drop rates"
            title="Drop rates"
            className="ob-btn-icon"
          >
            <Info className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      }
    >
      <div className="relative flex-1 min-h-0 flex flex-col justify-between p-4 sm:p-5 gap-4 ob-scroll">
        {/* Roulette Stage */}
        <div className="ob-panel-inset p-3.5 sm:p-4 flex flex-col items-center justify-center gap-3">
          <div className="w-full relative py-3">
            {/* Mechanical Forged-Gold Registration Needles */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center">
              <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[9px] border-t-[#E8A32A]" />
              <div className="w-0.5 h-2 bg-[#E8A32A]" />
            </div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center">
              <div className="w-0.5 h-2 bg-[#E8A32A]" />
              <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[9px] border-b-[#E8A32A]" />
            </div>
            <div className="absolute inset-y-2 left-1/2 -translate-x-1/2 w-[2px] bg-[#E8A32A]/45 z-20 pointer-events-none" />

            {/* Reel Viewport */}
            <div
              ref={reelContainerRef}
              className="w-full overflow-hidden relative rounded-lg border border-[rgba(232,238,246,0.08)] bg-[#0A0D12] py-2.5 px-1"
            >
              <div
                ref={reelTrackRef}
                className="flex items-center will-change-transform"
                style={{ gap: `${REEL_CARD_GAP}px` }}
              >
                {reelItems.map((item, idx) => {
                  const rarity = item.rarity || 'common';
                  const config = RARITY_CONFIG[rarity];
                  const isWinner = winnerSkin?.id === item.id && idx === WINNER_INDEX;

                  return (
                    <div
                      key={`${item.id}-${idx}`}
                      className={`shrink-0 rounded-lg p-2 pt-2.5 flex flex-col items-center justify-between border relative overflow-hidden bg-[#11161E] ${
                        isWinner && showWinReveal
                          ? 'border-[#E8A32A] bg-[#19202B]'
                          : 'border-[rgba(232,238,246,0.08)]'
                      }`}
                      style={{ width: `${REEL_CARD_WIDTH}px`, height: '120px' }}
                    >
                      {/* Top 2px rarity bar */}
                      <span
                        className="absolute inset-x-0 top-0 h-[2px]"
                        style={{ backgroundColor: config.color }}
                        aria-hidden="true"
                      />

                      <div className="w-full flex items-center justify-between gap-1">
                        <span
                          className="text-[10px] font-medium truncate max-w-[70px]"
                          style={{ color: config.color }}
                        >
                          {config.label}
                        </span>
                        <span className="font-num text-[10px] text-[#6B7687] capitalize">
                          {(item.archetype || 'cyber').slice(0, 5)}
                        </span>
                      </div>

                      {/* Real 3D Sculpted Snake Head Portrait */}
                      <SnakeAvatar
                        avatarId={getAvatarIdForSkin(item)}
                        size={48}
                        showBorder={false}
                        showBadge={false}
                        showGlow={false}
                        rounded="lg"
                        className="bg-[#0A0D12] border border-[rgba(232,238,246,0.08)]"
                      />

                      <p
                        className="w-full text-center text-xs font-medium text-[#EEF2F7] truncate leading-tight"
                        title={item.name}
                      >
                        {item.name}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="text-xs text-[#99A4B3] text-center">
            {isRolling
              ? 'Spinning crate reel...'
              : 'Each drop costs $1,000. Duplicates refund cash automatically.'}
          </p>
        </div>

        {/* Action Control Dock */}
        <div className="space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={isRolling}
              onClick={() => {
                playRetroButtonClick();
                setFastRoll((prev) => !prev);
              }}
              className={`ob-btn !h-9 !px-3 text-xs ${
                fastRoll
                  ? 'ob-btn-secondary !border-[#E8A32A]/60 !text-[#EEF2F7]'
                  : 'ob-btn-ghost'
              }`}
            >
              <Zap
                className={`w-3.5 h-3.5 shrink-0 ${fastRoll ? 'text-[#E8A32A]' : 'text-[#99A4B3]'}`}
                strokeWidth={1.75}
              />
              <span>Instant open: {fastRoll ? 'On' : 'Off'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  setShowCatalogModal(true);
                }}
                className="ob-btn ob-btn-secondary !h-9 !px-3 text-xs"
              >
                <Award className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                <span>All {SKINS.length} chassis</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  setShowOddsModal(true);
                }}
                className="ob-btn ob-btn-secondary !h-9 !px-3 text-xs"
              >
                <Info className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                <span>Drop rates</span>
              </button>
            </div>
          </div>

          <button
            id="btn-open-supply-crate"
            type="button"
            disabled={isRolling || coins < CRATE_PRICE}
            onClick={handleStartRoll}
            className={`ob-btn w-full !h-12 text-sm sm:text-base ${
              coins >= CRATE_PRICE ? 'ob-btn-primary chamfer-md' : 'ob-btn-secondary'
            }`}
          >
            <img
              src={GAME_ART.crate}
              alt=""
              aria-hidden="true"
              className="w-6 h-5 rounded object-cover border border-black/30 shrink-0"
            />
            <span>
              {coins >= CRATE_PRICE ? 'Open supply crate — $1,000' : 'Need $1,000 cash to open'}
            </span>
          </button>
        </div>

        {/* Win Reveal Overlay */}
        {showWinReveal && winnerSkin && (
          <div className="absolute inset-0 z-40 bg-[#06080C]/90 backdrop-blur-sm flex items-center justify-center p-4 ui-modal-backdrop">
            <div className="relative w-full max-w-md max-h-[88dvh] ob-scroll ob-panel-solid overflow-hidden flex flex-col items-center text-center ui-modal-dialog">
              <div
                className="h-[3px] w-full shrink-0"
                style={{ backgroundColor: RARITY_CONFIG[winnerSkin.rarity || 'common'].color }}
              />

              <button
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  setShowWinReveal(false);
                }}
                aria-label="Dismiss reveal"
                className="absolute top-3 right-3 ob-btn-icon !w-8 !h-8 !min-w-[32px] !min-h-[32px]"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>

              <div className="w-full p-5 flex flex-col items-center gap-3.5">
                <span
                  className="text-xs font-medium"
                  style={{ color: RARITY_CONFIG[winnerSkin.rarity || 'common'].color }}
                >
                  {RARITY_CONFIG[winnerSkin.rarity || 'common'].label}
                </span>

                <div className="w-full max-w-[260px]">
                  <SnakePreviewCanvas skin={winnerSkin} weaponType="ar" width={260} height={116} />
                </div>

                <div>
                  <h3 className="text-xl font-semibold text-[#EEF2F7]">
                    {winnerSkin.name}
                  </h3>
                  <p className="text-xs text-[#99A4B3] mt-1">{winnerSkin.description}</p>
                </div>

                {duplicateCashback !== null ? (
                  <div className="px-3 py-1.5 rounded-md bg-[#E8A32A]/12 border border-[#E8A32A]/40 font-num text-xs font-medium text-[#E8A32A] flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Duplicate refund +${duplicateCashback.toLocaleString()}</span>
                  </div>
                ) : (
                  <div className="px-3 py-1.5 rounded-md bg-[#38B778]/12 border border-[#38B778]/35 text-xs font-medium text-[#38B778] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>New chassis unlocked</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 w-full pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playRetroButtonClick();
                      onEquipSkin(winnerSkin.id);
                      setShowWinReveal(false);
                    }}
                    className="ob-btn ob-btn-primary chamfer-sm !h-10 text-xs"
                  >
                    <Check className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span>{selectedSkinId === winnerSkin.id ? 'Equipped' : 'Equip now'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={coins < CRATE_PRICE}
                    onClick={() => {
                      playRetroButtonClick();
                      setShowWinReveal(false);
                      handleStartRoll();
                    }}
                    className="ob-btn ob-btn-secondary !h-10 text-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span>Open again</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Drop Odds Overlay */}
        {showOddsModal && (
          <div
            className="absolute inset-0 z-50 bg-[#06080C]/90 backdrop-blur-sm flex items-center justify-center p-4 ui-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowOddsModal(false);
            }}
          >
            <div className="w-full max-w-md ob-panel-solid overflow-hidden flex flex-col max-h-[86dvh] ui-modal-dialog">
              <div className="flex items-center justify-between h-14 px-5 bg-[#0E1219] border-b border-[rgba(232,238,246,0.08)] shrink-0">
                <div className="flex items-center gap-3">
                  <span className="w-0.5 h-5 rounded-full bg-[#E8A32A]" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-[#EEF2F7]">
                    Drop rates &amp; cashback
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOddsModal(false)}
                  aria-label="Close drop rates"
                  className="ob-btn-icon !w-8 !h-8 !min-w-[32px] !min-h-[32px]"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-2 ob-scroll">
                {(Object.keys(RARITY_CONFIG) as SkinRarity[]).map((key) => {
                  const cfg = RARITY_CONFIG[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#0E1219] border border-[rgba(232,238,246,0.08)] gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cfg.color }}
                        />
                        <span className="text-sm font-medium text-[#EEF2F7] truncate">
                          {cfg.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 font-num text-xs shrink-0">
                        <span className="text-[#EEF2F7] font-medium">{cfg.dropRate.toFixed(1)}%</span>
                        <span className="text-[#E8A32A]">+${cfg.cashback}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-5 py-3 bg-[#0E1219] border-t border-[rgba(232,238,246,0.08)] shrink-0">
                <button
                  type="button"
                  onClick={() => setShowOddsModal(false)}
                  className="ob-btn ob-btn-secondary w-full !h-9 text-xs"
                >
                  Back to crate
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Full Catalog Overlay */}
        {showCatalogModal && (
          <div
            className="absolute inset-0 z-50 bg-[#06080C]/90 backdrop-blur-sm flex items-center justify-center p-4 ui-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowCatalogModal(false);
            }}
          >
            <div className="w-full max-w-2xl ob-panel-solid overflow-hidden flex flex-col max-h-[86dvh] ui-modal-dialog">
              <div className="flex items-center justify-between h-14 px-5 bg-[#0E1219] border-b border-[rgba(232,238,246,0.08)] shrink-0">
                <div className="flex items-center gap-3">
                  <span className="w-0.5 h-5 rounded-full bg-[#E8A32A]" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-[#EEF2F7]">
                    Crate manifest ({SKINS.length} chassis)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCatalogModal(false)}
                  aria-label="Close crate manifest"
                  className="ob-btn-icon !w-8 !h-8 !min-w-[32px] !min-h-[32px]"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="flex-1 p-4 sm:p-5 ob-scroll scrollbar-thin space-y-4">
                {(Object.keys(RARITY_CONFIG) as SkinRarity[]).map((rKey) => {
                  const cfg = RARITY_CONFIG[rKey];
                  const raritySkins = SKINS.filter((s) => s.rarity === rKey);
                  return (
                    <div key={rKey} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className="text-xs font-medium"
                          style={{ color: cfg.color }}
                        >
                          {cfg.label} ({raritySkins.length})
                        </span>
                        <span className="font-num text-xs text-[#6B7687]">
                          {cfg.dropRate}%
                        </span>
                      </div>
                      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2">
                        {raritySkins.map((s) => {
                          const owned = unlockedSkinIds.includes(s.id);
                          return (
                            <div
                              key={s.id}
                              className={`p-2 rounded-lg border flex items-center gap-2 ${
                                owned
                                  ? 'bg-[#19202B] border-[rgba(232,238,246,0.14)]'
                                  : 'bg-[#0E1219] border-[rgba(232,238,246,0.06)] opacity-70'
                              }`}
                            >
                              <SnakeAvatar
                                avatarId={getAvatarIdForSkin(s)}
                                size={28}
                                showBorder={false}
                                showBadge={false}
                                showGlow={false}
                                rounded="md"
                                className="bg-[#0A0D12] shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium text-[#EEF2F7] truncate">
                                  {s.name}
                                </p>
                                <p className="text-[11px] text-[#6B7687] capitalize truncate">
                                  {s.archetype}
                                </p>
                              </div>
                              {owned && (
                                <Check className="w-3.5 h-3.5 text-[#38B778] shrink-0" strokeWidth={2} />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-5 py-3 bg-[#0E1219] border-t border-[rgba(232,238,246,0.08)] shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCatalogModal(false)}
                  className="ob-btn ob-btn-secondary w-full !h-9 text-xs"
                >
                  Back to crate
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
