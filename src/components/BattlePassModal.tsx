import React from 'react';
import { PlayerProfile } from '../types';
import { BATTLE_PASS_TIERS, getBattlePassLevel } from '../utils/progression';
import { Trophy, Check, Lock, Gift, Coins, Sparkles, Shield } from 'lucide-react';
import { playCashSound } from '../utils/audio';
import { ModalShell } from './ui/OrdnancePrimitives';

interface BattlePassModalProps {
  profile: PlayerProfile;
  onUpdateProfile: (updated: Partial<PlayerProfile>) => void;
  onClose: () => void;
}

export const BattlePassModal: React.FC<BattlePassModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const xp = profile.battlePassXp || 0;
  const claimedTiers = profile.claimedBattlePassTiers || profile.claimedPassTiers || [];
  const status = getBattlePassLevel(xp);

  const handleClaim = (tierNum: number) => {
    const tierDef = BATTLE_PASS_TIERS.find((t) => t.tier === tierNum);
    if (!tierDef || tierNum > status.currentTier || claimedTiers.includes(tierNum)) return;

    playCashSound();
    const newClaimed = [...claimedTiers, tierNum];
    const updates: Partial<PlayerProfile> = {
      claimedBattlePassTiers: newClaimed,
      claimedPassTiers: newClaimed,
    };

    if (tierDef.rewardType === 'coins' && typeof tierDef.rewardValue === 'number') {
      updates.coins = (profile.coins || 0) + tierDef.rewardValue;
    } else if (tierDef.rewardType === 'trail' && typeof tierDef.rewardValue === 'string') {
      const curTrails = profile.unlockedTrailIds || ['none'];
      if (!curTrails.includes(tierDef.rewardValue as any)) {
        updates.unlockedTrailIds = [...curTrails, tierDef.rewardValue as any];
        updates.unlockedTrails = [...curTrails, tierDef.rewardValue as any];
      }
    } else if (tierDef.rewardType === 'skin' && typeof tierDef.rewardValue === 'string') {
      const curSkins = profile.unlockedSkinIds || ['cyber-viper'];
      if (!curSkins.includes(tierDef.rewardValue)) {
        updates.unlockedSkinIds = [...curSkins, tierDef.rewardValue];
      }
    }

    onUpdateProfile(updates);
  };

  const handleClaimAll = () => {
    let bonusCoins = 0;
    const newTrails = [...(profile.unlockedTrailIds || ['none'])];
    const newSkins = [...(profile.unlockedSkinIds || ['cyber-viper'])];
    const newClaimed = [...claimedTiers];

    for (let t = 1; t <= status.currentTier; t++) {
      if (!newClaimed.includes(t)) {
        newClaimed.push(t);
        const tierDef = BATTLE_PASS_TIERS.find((x) => x.tier === t);
        if (tierDef) {
          if (tierDef.rewardType === 'coins' && typeof tierDef.rewardValue === 'number') {
            bonusCoins += tierDef.rewardValue;
          } else if (tierDef.rewardType === 'trail' && typeof tierDef.rewardValue === 'string') {
            if (!newTrails.includes(tierDef.rewardValue as any)) {
              newTrails.push(tierDef.rewardValue as any);
            }
          } else if (tierDef.rewardType === 'skin' && typeof tierDef.rewardValue === 'string') {
            if (!newSkins.includes(tierDef.rewardValue)) {
              newSkins.push(tierDef.rewardValue);
            }
          }
        }
      }
    }

    if (newClaimed.length > claimedTiers.length) {
      playCashSound();
      onUpdateProfile({
        coins: (profile.coins || 0) + bonusCoins,
        claimedBattlePassTiers: newClaimed,
        claimedPassTiers: newClaimed,
        unlockedTrailIds: newTrails,
        unlockedTrails: newTrails,
        unlockedSkinIds: newSkins,
      });
    }
  };

  const unclaimedCount = BATTLE_PASS_TIERS.filter(
    (t) => t.tier <= status.currentTier && !claimedTiers.includes(t.tier)
  ).length;

  return (
    <ModalShell
      title="Season 1 pass"
      badge={`Tier ${status.currentTier}/15`}
      icon={<Trophy className="w-4 h-4" strokeWidth={1.75} />}
      maxWidthClass="max-w-4xl"
      onClose={onClose}
      headerRight={
        unclaimedCount > 0 ? (
          <button
            type="button"
            onClick={handleClaimAll}
            className="ob-btn ob-btn-primary chamfer-sm !h-8 !px-3 text-xs"
          >
            <Gift className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>Claim all ({unclaimedCount})</span>
          </button>
        ) : undefined
      }
    >
      {/* Level Progression Strip */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#0E1219] border-b border-[rgba(232,238,246,0.08)] flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="w-12 h-12 rounded-lg bg-[#19202B] border border-[#E8A32A]/50 flex flex-col items-center justify-center shrink-0">
            <span className="text-[10px] font-medium text-[#99A4B3] leading-none">
              Tier
            </span>
            <span className="font-num text-lg font-medium text-[#EEF2F7] leading-tight">
              {status.currentTier}
            </span>
          </div>

          <div className="min-w-0 flex-1 max-w-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#EEF2F7]">
                {status.isMaxTier ? 'Max tier reached' : `Next: Tier ${status.currentTier + 1}`}
              </span>
              <span className="font-num text-xs font-medium text-[#E8A32A]">
                {xp.toLocaleString()} XP
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#0A0D12] rounded-full mt-2 overflow-hidden border border-[rgba(232,238,246,0.08)]">
              <div
                className="h-full w-full bg-[#E8A32A] origin-left transition-transform duration-300"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, status.percentToNextTier / 100))})` }}
              />
            </div>
            <span className="font-num text-[11px] text-[#6B7687] mt-1 block">
              {status.isMaxTier
                ? 'All 15 tiers unlocked'
                : `${status.xpIntoCurrentTier.toLocaleString()} / 1,000 XP to next tier`}
            </span>
          </div>
        </div>

        <div className="text-xs text-[#99A4B3] shrink-0 md:text-right">
          <span className="text-[11px] font-medium text-[#6B7687] block">XP sources</span>
          <span>Eliminations (+120) · Match score · Horde waves (+250)</span>
        </div>
      </div>

      {/* Tiers Grid */}
      <div className="p-4 sm:p-5 ob-scroll scrollbar-thin flex-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {BATTLE_PASS_TIERS.map((tier) => {
            const isUnlocked = tier.tier <= status.currentTier;
            const isClaimed = claimedTiers.includes(tier.tier);
            const canClaim = isUnlocked && !isClaimed;

            return (
              <div
                key={tier.tier}
                className={`relative p-3.5 rounded-lg border flex flex-col justify-between gap-3 transition-colors overflow-hidden ${
                  isClaimed
                    ? 'border-[rgba(56,183,120,0.28)] bg-[#11161E]'
                    : canClaim
                    ? 'border-[#E8A32A]/70 bg-[#19202B]'
                    : isUnlocked
                    ? 'border-[rgba(232,238,246,0.12)] bg-[#11161E]'
                    : 'border-[rgba(232,238,246,0.06)] bg-[#0E1219] opacity-75'
                }`}
              >
                {canClaim && (
                  <span className="absolute inset-y-0 left-0 w-0.5 bg-[#E8A32A]" aria-hidden="true" />
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-md bg-[#0A0D12] border border-[rgba(232,238,246,0.08)] flex items-center justify-center shrink-0 text-[#99A4B3]">
                      {tier.rewardType === 'coins' ? (
                        <Coins className="w-4 h-4 text-[#E8A32A]" strokeWidth={1.75} />
                      ) : tier.rewardType === 'trail' ? (
                        <Sparkles className="w-4 h-4" strokeWidth={1.75} />
                      ) : (
                        <Shield className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="font-num text-[11px] text-[#6B7687] block">
                        Tier {tier.tier} · {tier.requiredXp.toLocaleString()} XP
                      </span>
                      <h4 className="text-sm font-medium text-[#EEF2F7] leading-snug truncate">
                        {tier.rewardName}
                      </h4>
                    </div>
                  </div>

                  {isClaimed ? (
                    <span className="text-[11px] font-medium text-[#38B778] flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Claimed</span>
                    </span>
                  ) : !isUnlocked ? (
                    <Lock className="w-3.5 h-3.5 text-[#6B7687] shrink-0 mt-0.5" strokeWidth={1.75} />
                  ) : null}
                </div>

                <div className="pt-2.5 border-t border-[rgba(232,238,246,0.08)] flex items-center justify-between gap-2">
                  <span className="text-xs text-[#6B7687]">
                    {tier.rewardType === 'coins'
                      ? 'Currency'
                      : tier.rewardType === 'trail'
                      ? 'Exhaust trail'
                      : 'Chassis skin'}
                  </span>

                  {canClaim ? (
                    <button
                      type="button"
                      onClick={() => handleClaim(tier.tier)}
                      className="ob-btn ob-btn-primary !h-8 !px-3 text-xs"
                    >
                      Claim
                    </button>
                  ) : isClaimed ? (
                    <span className="text-xs text-[#6B7687]">In locker</span>
                  ) : (
                    <span className="font-num text-xs text-[#6B7687]">
                      {(tier.requiredXp - xp).toLocaleString()} XP left
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ModalShell>
  );
};
