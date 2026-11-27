import React, { useState, useRef, useEffect } from 'react';
import { SkinDef, SkinRarity } from '../types';
import { SKINS, RARITY_CONFIG, rollSkinFromCrate } from '../utils/skins';
import { SnakePreviewCanvas } from './SnakePreviewCanvas';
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
const REEL_CARD_WIDTH = 118;
const REEL_CARD_GAP = 10;
const TOTAL_CARD_STRIDE = REEL_CARD_WIDTH + REEL_CARD_GAP;
const REEL_TOTAL_ITEMS = 50;
const WINNER_INDEX = 40;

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
      title="Spec-Ops Supply Crate"
      subtitle="96 chassis across 6 rarity tiers · automatic duplicate cashback"
      badge="UNIT 74B"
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
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#141921] border border-[#F5A623]/40 font-num text-xs sm:text-sm font-bold text-[#F5A623]">
            <Coins className="w-3.5 h-3.5 shrink-0" />
            <span>${coins.toLocaleString()}</span>
          </div>
          <button
            id="btn-crate-odds"
            type="button"
            onClick={() => {
              playRetroButtonClick();
              setShowOddsModal(true);
            }}
            aria-label="Drop Odds"
            title="Drop Odds"
            className="ob-btn-icon"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      }
    >
      <div className="relative flex-1 min-h-0 flex flex-col justify-between p-4 sm:p-5 gap-4 ob-scroll">
        {/* Roulette Stage */}
        <div className="ob-panel-inset ob-reticle-corners p-3 sm:p-4 flex flex-col items-center justify-center gap-3">
          <div className="w-full relative py-3">
            {/* Mechanical Amber Needles */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center">
              <div className="w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[10px] border-t-[#F5A623]" />
              <div className="w-0.5 h-2.5 bg-[#F5A623]" />
            </div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center">
              <div className="w-0.5 h-2.5 bg-[#F5A623]" />
              <div className="w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-b-[10px] border-b-[#F5A623]" />
            </div>
            <div className="absolute inset-y-2 left-1/2 -translate-x-1/2 w-[2px] bg-[#F5A623]/45 z-20 pointer-events-none" />

            {/* Reel Viewport */}
            <div
              ref={reelContainerRef}
              className="w-full overflow-hidden relative rounded-xl border border-[#28313E] bg-[#0B0F13] py-2.5 px-1"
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
                      className={`shrink-0 rounded-lg p-2 flex flex-col items-center justify-between border relative overflow-hidden ${config.borderColor} ${config.bgColor} ${
                        isWinner && showWinReveal ? 'ring-2 ring-[#F5A623]' : ''
                      }`}
                      style={{ width: `${REEL_CARD_WIDTH}px`, height: '116px' }}
                    >
                      <div className="w-full flex items-center justify-between gap-1">
                        <span
                          className="font-num text-[9px] font-bold uppercase px-1.5 py-0.5 rounded truncate max-w-[68px]"
                          style={{ backgroundColor: `${config.color}20`, color: config.color }}
                        >
                          {config.label}
                        </span>
                        <span className="font-num text-[9px] text-[#98A3B3] uppercase">
                          {(item.archetype || 'cyber').slice(0, 4)}
                        </span>
                      </div>

                      <div
                        className="w-10 h-10 rounded-full border-2 flex items-center justify-center"
                        style={{
                          backgroundColor: item.primaryColor,
                          borderColor: item.accentColor,
                        }}
                      >
                        <div
                          className="w-3.5 h-3.5 rounded-full border"
                          style={{
                            backgroundColor: item.secondaryColor,
                            borderColor: item.eyeColor,
                          }}
                        />
                      </div>

                      <p
                        className="w-full text-center font-display text-xs font-bold uppercase truncate leading-tight"
                        style={{ color: config.color }}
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

          <p className="font-num text-xs text-[#98A3B3] text-center">
            {isRolling
              ? 'Spinning manifest reel...'
              : 'Each drop costs $1,000 cash. Duplicate chassis refund cash automatically.'}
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
              className={`ob-btn !min-h-[38px] !px-3 text-xs ${
                fastRoll
                  ? 'ob-btn-secondary border-[#F5A623] text-[#F5A623]'
                  : 'ob-btn-ghost'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Instant Open: {fastRoll ? 'ON' : 'OFF'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  setShowCatalogModal(true);
                }}
                className="ob-btn ob-btn-secondary !min-h-[38px] !px-3 text-xs"
              >
                <Award className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
                <span>All 96 Skins</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  setShowOddsModal(true);
                }}
                className="ob-btn ob-btn-secondary !min-h-[38px] !px-3 text-xs"
              >
                <Info className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
                <span>Odds</span>
              </button>
            </div>
          </div>

          <button
            id="btn-open-supply-crate"
            type="button"
            disabled={isRolling || coins < CRATE_PRICE}
            onClick={handleStartRoll}
            className={`ob-btn w-full !min-h-[52px] text-base tracking-widest ${
              coins >= CRATE_PRICE ? 'ob-btn-primary' : 'ob-btn-secondary'
            }`}
          >
            <img
              src={GAME_ART.crate}
              alt=""
              aria-hidden="true"
              className="w-7 h-5 rounded object-cover border border-black/30 shrink-0"
            />
            <span>
              {coins >= CRATE_PRICE ? 'OPEN SUPPLY CRATE ($1,000)' : 'NEED $1,000 CASH TO OPEN'}
            </span>
          </button>
        </div>

        {/* Win Reveal Overlay */}
        {showWinReveal && winnerSkin && (
          <div className="absolute inset-0 z-40 bg-[#06080B]/92 backdrop-blur-sm flex items-center justify-center p-4">
            <div
              className={`relative w-full max-w-md max-h-[88dvh] ob-scroll rounded-xl p-5 border-2 flex flex-col items-center text-center gap-3 ${
                RARITY_CONFIG[winnerSkin.rarity || 'common'].borderColor
              } ${RARITY_CONFIG[winnerSkin.rarity || 'common'].bgColor}`}
            >
              <button
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  setShowWinReveal(false);
                }}
                aria-label="Dismiss reveal"
                className="absolute top-3 right-3 ob-btn-icon !w-8 !h-8 !min-w-[32px] !min-h-[32px]"
              >
                <X className="w-4 h-4" />
              </button>

              <span
                className="px-2.5 py-0.5 rounded font-num text-[11px] font-bold uppercase border"
                style={{
                  color: RARITY_CONFIG[winnerSkin.rarity || 'common'].color,
                  borderColor: `${RARITY_CONFIG[winnerSkin.rarity || 'common'].color}60`,
                  backgroundColor: '#0B0F13',
                }}
              >
                {RARITY_CONFIG[winnerSkin.rarity || 'common'].label}
              </span>

              <div className="w-full max-w-[260px]">
                <SnakePreviewCanvas skin={winnerSkin} weaponType="ar" width={260} height={116} />
              </div>

              <div>
                <h3
                  className="font-display text-xl font-extrabold uppercase tracking-wide"
                  style={{ color: RARITY_CONFIG[winnerSkin.rarity || 'common'].color }}
                >
                  {winnerSkin.name}
                </h3>
                <p className="text-xs text-[#98A3B3] mt-1">{winnerSkin.description}</p>
              </div>

              {duplicateCashback !== null ? (
                <div className="px-3 py-1.5 rounded-lg bg-[#F5A623]/15 border border-[#F5A623]/50 font-num text-xs font-bold text-[#F5A623] flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5" />
                  <span>Duplicate Refund: +${duplicateCashback.toLocaleString()}</span>
                </div>
              ) : (
                <div className="px-3 py-1.5 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/45 font-num text-xs font-bold text-[#22C55E] flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>New Chassis Unlocked</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 w-full pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    onEquipSkin(winnerSkin.id);
                    setShowWinReveal(false);
                  }}
                  className="ob-btn ob-btn-primary !min-h-[42px] text-xs"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{selectedSkinId === winnerSkin.id ? 'Equipped' : 'Equip Now'}</span>
                </button>

                <button
                  type="button"
                  disabled={coins < CRATE_PRICE}
                  onClick={() => {
                    playRetroButtonClick();
                    setShowWinReveal(false);
                    handleStartRoll();
                  }}
                  className="ob-btn ob-btn-secondary !min-h-[42px] text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Open Again</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Drop Odds Overlay */}
        {showOddsModal && (
          <div
            className="absolute inset-0 z-50 bg-[#06080B]/92 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowOddsModal(false);
            }}
          >
            <div className="w-full max-w-md ob-panel-solid p-5 flex flex-col gap-3 max-h-[86dvh] ob-scroll">
              <div className="flex items-center justify-between border-b border-[#28313E] pb-3">
                <h3 className="font-display text-base font-extrabold uppercase text-[#F1F3F5]">
                  Drop Rates &amp; Cashback
                </h3>
                <button
                  type="button"
                  onClick={() => setShowOddsModal(false)}
                  className="ob-btn-icon !w-8 !h-8 !min-w-[32px] !min-h-[32px]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                {(Object.keys(RARITY_CONFIG) as SkinRarity[]).map((key) => {
                  const cfg = RARITY_CONFIG[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-[#0E1218] border border-[#28313E] gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cfg.color }}
                        />
                        <span
                          className="font-display text-xs font-extrabold uppercase truncate"
                          style={{ color: cfg.color }}
                        >
                          {cfg.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-num text-xs shrink-0">
                        <span className="text-[#F1F3F5] font-bold">{cfg.dropRate.toFixed(1)}%</span>
                        <span className="text-[#F5A623]">+${cfg.cashback}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowOddsModal(false)}
                className="ob-btn ob-btn-secondary w-full !min-h-[38px] text-xs"
              >
                Back to Crate
              </button>
            </div>
          </div>
        )}

        {/* Full 96-Skin Catalog Overlay */}
        {showCatalogModal && (
          <div
            className="absolute inset-0 z-50 bg-[#06080B]/92 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowCatalogModal(false);
            }}
          >
            <div className="w-full max-w-2xl ob-panel-solid p-5 flex flex-col gap-3 max-h-[86dvh] overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#28313E] pb-3 shrink-0">
                <h3 className="font-display text-base font-extrabold uppercase text-[#F1F3F5]">
                  Full Crate Manifest (96 Chassis)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCatalogModal(false)}
                  className="ob-btn-icon !w-8 !h-8 !min-w-[32px] !min-h-[32px]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 ob-scroll scrollbar-thin pr-1 space-y-4">
                {(Object.keys(RARITY_CONFIG) as SkinRarity[]).map((rKey) => {
                  const cfg = RARITY_CONFIG[rKey];
                  const raritySkins = SKINS.filter((s) => s.rarity === rKey);
                  return (
                    <div key={rKey} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span
                          className="font-display text-xs font-extrabold uppercase"
                          style={{ color: cfg.color }}
                        >
                          {cfg.label} ({raritySkins.length})
                        </span>
                        <span className="font-num text-[11px] text-[#98A3B3]">
                          {cfg.dropRate}%
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {raritySkins.map((s) => {
                          const owned = unlockedSkinIds.includes(s.id);
                          return (
                            <div
                              key={s.id}
                              className={`p-2 rounded-lg border flex items-center justify-between gap-1.5 ${
                                owned
                                  ? 'bg-[#141921] border-[#333F50]'
                                  : 'bg-[#0E1218] border-[#222A36] opacity-65'
                              }`}
                            >
                              <div className="min-w-0">
                                <p
                                  className="font-display text-xs font-bold uppercase truncate"
                                  style={{ color: cfg.color }}
                                >
                                  {s.name}
                                </p>
                                <p className="font-num text-[10px] text-[#98A3B3] uppercase">
                                  {s.archetype}
                                </p>
                              </div>
                              {owned && (
                                <Check className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowCatalogModal(false)}
                className="ob-btn ob-btn-secondary w-full !min-h-[38px] text-xs shrink-0"
              >
                Back to Crate
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
