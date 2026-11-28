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
      title="Exhaust trails"
      icon={<Sparkles className="w-4 h-4" strokeWidth={1.75} />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      headerRight={
        <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-[#19202B] border border-[rgba(232,238,246,0.08)] font-num text-xs font-medium text-[#E8A32A]">
          <Coins className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>${profile.coins.toLocaleString()}</span>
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
              className={`relative p-4 rounded-lg border flex flex-col justify-between gap-3 transition-colors overflow-hidden ${
                isEquipped
                  ? 'border-[#E8A32A]/70 bg-[#19202B]'
                  : isUnlocked
                  ? 'border-[rgba(232,238,246,0.12)] bg-[#11161E]'
                  : 'border-[rgba(232,238,246,0.06)] bg-[#0E1219]'
              }`}
            >
              {isEquipped && (
                <span className="absolute inset-y-0 left-0 w-0.5 bg-[#E8A32A]" aria-hidden="true" />
              )}

              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-md border border-white/15 shrink-0"
                      style={{ backgroundColor: trail.color }}
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-medium text-[#EEF2F7] truncate">
                        {trail.name}
                      </h3>
                      <span className="text-[11px] text-[#6B7687] capitalize">
                        {(trail.rarity || trail.badge).toLowerCase()}
                      </span>
                    </div>
                  </div>
                  {isEquipped && (
                    <span className="text-[11px] font-medium text-[#38B778] shrink-0">
                      Active
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#99A4B3] leading-relaxed mb-3">{trail.description}</p>

                <div className="h-1.5 rounded-full overflow-hidden bg-[#0A0D12] border border-[rgba(232,238,246,0.08)]">
                  <div className="h-full w-full" style={{ backgroundColor: trail.color }} />
                </div>
              </div>

              <div className="pt-2.5 border-t border-[rgba(232,238,246,0.08)]">
                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => handleEquip(trail.id)}
                    disabled={isEquipped}
                    className={`ob-btn w-full !h-9 text-xs ${
                      isEquipped ? 'ob-btn-ghost' : 'ob-btn-primary chamfer-sm'
                    }`}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#38B778]" strokeWidth={2} />
                        <span>Equipped</span>
                      </>
                    ) : (
                      <span>Equip trail</span>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleBuy(trail)}
                    disabled={!canAfford}
                    className={`ob-btn w-full !h-9 text-xs ${
                      canAfford ? 'ob-btn-primary chamfer-sm' : 'ob-btn-secondary'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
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
