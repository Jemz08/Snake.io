import React from 'react';
import { PlayerProfile, TrailType } from '../types';
import { TRAILS, TrailDef } from '../utils/trails';
import { Sparkles, Check, Lock, Coins } from 'lucide-react';
import { playRetroButtonClick, playCashSound } from '../utils/audio';
import { ModalShell } from './ui/OrdnancePrimitives';

interface TrailsModalProps {
  profile: PlayerProfile;
  onUpdateProfile: (updated: Partial<PlayerProfile>) => void;
  onClose: () => void;
}

export const TrailsModal: React.FC<TrailsModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const unlockedTrails = profile.unlockedTrailIds || profile.unlockedTrails || ['none'];
  const selectedTrail = profile.selectedTrailId || 'none';

  const handleEquip = (trailId: TrailType) => {
    playRetroButtonClick();
    onUpdateProfile({ selectedTrailId: trailId });
  };

  const handleBuy = (trail: TrailDef) => {
    if (profile.coins < trail.price) return;
    playCashSound();
    const newUnlocked = [...unlockedTrails, trail.id];
    onUpdateProfile({
      coins: profile.coins - trail.price,
      unlockedTrailIds: newUnlocked,
      unlockedTrails: newUnlocked,
      selectedTrailId: trail.id,
    });
  };

  return (
    <ModalShell
      title="Exhaust Trails"
      subtitle="Particle wake emitters deployed behind your serpent in battle"
      icon={<Sparkles className="w-5 h-5" />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      headerRight={
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#141921] border border-[#F5A623]/40 font-num text-xs font-bold text-[#F5A623]">
          <Coins className="w-3.5 h-3.5 shrink-0" />
          <span>${profile.coins.toLocaleString()}</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#98A3B3] truncate">
            Active across all 6 arena game modes.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ob-btn ob-btn-secondary !min-h-[36px] !px-4 text-xs shrink-0"
          >
            Done
          </button>
        </div>
      }
    >
      <div className="p-4 sm:p-5 ob-scroll scrollbar-thin grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
        {TRAILS.map((trail) => {
          const isUnlocked = unlockedTrails.includes(trail.id);
          const isEquipped = selectedTrail === trail.id;
          const canAfford = profile.coins >= trail.price;

          return (
            <div
              key={trail.id}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                isEquipped
                  ? 'border-[#F5A623] bg-[#1D1810]'
                  : isUnlocked
                  ? 'border-[#333F50] bg-[#141921]'
                  : 'border-[#222A36] bg-[#0E1218]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg border border-white/15 shrink-0"
                      style={{ backgroundColor: trail.color }}
                    />
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold uppercase text-[#F1F3F5] truncate">
                        {trail.name}
                      </h3>
                      <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3]">
                        {trail.rarity || trail.badge}
                      </span>
                    </div>
                  </div>
                  {isEquipped && (
                    <span className="px-2 py-0.5 rounded bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-num text-[10px] font-bold shrink-0">
                      ACTIVE
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#98A3B3] leading-relaxed mb-3">{trail.description}</p>

                {/* Clean solid swatch strip */}
                <div className="h-2 rounded-full overflow-hidden bg-[#090C10] border border-[#222A36]">
                  <div className="h-full w-full" style={{ backgroundColor: trail.color }} />
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#222A36]">
                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => handleEquip(trail.id)}
                    disabled={isEquipped}
                    className={`ob-btn w-full !min-h-[36px] text-xs ${
                      isEquipped ? 'ob-btn-ghost' : 'ob-btn-primary'
                    }`}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span>Equipped</span>
                      </>
                    ) : (
                      <span>Equip Trail</span>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleBuy(trail)}
                    disabled={!canAfford}
                    className={`ob-btn w-full !min-h-[36px] text-xs ${
                      canAfford ? 'ob-btn-primary' : 'ob-btn-secondary'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Unlock — ${trail.price.toLocaleString()}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
};
