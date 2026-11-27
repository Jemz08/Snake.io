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
      title="Season 1 Pass"
      subtitle="Earn XP from eliminations, survival score, and Horde waves"
      badge="FREE TRACK"
      icon={<Trophy className="w-5 h-5" />}
      maxWidthClass="max-w-4xl"
      onClose={onClose}
      headerRight={
        unclaimedCount > 0 ? (
          <button
            type="button"
            onClick={handleClaimAll}
            className="ob-btn ob-btn-primary !min-h-[36px] !px-3 text-xs"
          >
            <Gift className="w-3.5 h-3.5 shrink-0" />
            <span>Claim All ({unclaimedCount})</span>
          </button>
        ) : undefined
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#98A3B3]">
          <span>All 15 tiers are earned directly through arena matches.</span>
          <span className="font-num font-bold text-[#F5A623]">Season 1 Active</span>
        </div>
      }
    >
      {/* Level Progression Banner — 100% responsive width (no fixed w-64 leak!) */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#0F1319] border-b border-[#28313E] flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="w-13 h-13 rounded-xl bg-[#1B222C] border border-[#F5A623]/60 flex flex-col items-center justify-center shrink-0">
            <span className="font-num text-[9px] font-bold text-[#F5A623] uppercase leading-none">
              TIER
            </span>
            <span className="font-num text-xl font-bold text-[#F1F3F5] leading-tight">
              {status.currentTier}
            </span>
          </div>

          <div className="min-w-0 flex-1 max-w-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-sm font-bold uppercase text-[#F1F3F5]">
                {status.isMaxTier ? 'Max Tier Reached' : `Next: Tier ${status.currentTier + 1}`}
              </span>
              <span className="font-num text-xs font-bold text-[#F5A623]">
                {xp.toLocaleString()} XP
              </span>
            </div>
            <div className="w-full h-2 bg-[#090C10] rounded-full mt-1.5 overflow-hidden border border-[#28313E]">
              <div
                className="h-full bg-[#F5A623] transition-all duration-300"
                style={{ width: `${status.percentToNextTier}%` }}
              />
            </div>
            <span className="font-num text-[11px] text-[#98A3B3] mt-1 block">
              {status.isMaxTier
                ? 'All 15 tiers unlocked'
                : `${status.xpIntoCurrentTier.toLocaleString()} / 1,000 XP to next tier`}
            </span>
          </div>
        </div>

        <div className="ob-panel-inset px-3 py-2 text-xs text-[#98A3B3] shrink-0">
          <span className="font-num text-[10px] font-bold uppercase text-[#F5A623] block">
            XP SOURCES
          </span>
          <span>Eliminations (+120) · Match score · Horde waves (+250)</span>
        </div>
      </div>

      {/* Tiers Grid */}
      <div className="p-4 sm:p-5 ob-scroll scrollbar-thin flex-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BATTLE_PASS_TIERS.map((tier) => {
            const isUnlocked = tier.tier <= status.currentTier;
            const isClaimed = claimedTiers.includes(tier.tier);
            const canClaim = isUnlocked && !isClaimed;

            return (
              <div
                key={tier.tier}
                className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                  isClaimed
                    ? 'border-[#22C55E]/40 bg-[#111B16]'
                    : canClaim
                    ? 'border-[#F5A623] bg-[#1D1810]'
                    : isUnlocked
                    ? 'border-[#333F50] bg-[#141921]'
                    : 'border-[#222A36] bg-[#0E1218] opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#0B0F13] border border-[#28313E] flex items-center justify-center shrink-0 text-[#F5A623]">
                      {tier.rewardType === 'coins' ? (
                        <Coins className="w-4 h-4" />
                      ) : tier.rewardType === 'trail' ? (
                        <Sparkles className="w-4 h-4" />
                      ) : (
                        <Shield className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="font-num text-[10px] font-bold text-[#F5A623] uppercase block">
                        Tier {tier.tier} · {tier.requiredXp.toLocaleString()} XP
                      </span>
                      <h4 className="font-display text-sm font-bold uppercase text-[#F1F3F5] leading-snug truncate">
                        {tier.rewardName.replace(/★/g, '').trim()}
                      </h4>
                    </div>
                  </div>

                  {isClaimed ? (
                    <span className="px-1.5 py-0.5 rounded bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-num text-[10px] font-bold flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3" /> DONE
                    </span>
                  ) : !isUnlocked ? (
                    <Lock className="w-3.5 h-3.5 text-[#667385] shrink-0 mt-0.5" />
                  ) : null}
                </div>

                <div className="pt-2.5 border-t border-[#222A36] flex items-center justify-between gap-2">
                  <span className="font-num text-[10px] uppercase font-bold text-[#98A3B3]">
                    {tier.rewardType === 'coins'
                      ? 'Currency'
                      : tier.rewardType === 'trail'
                      ? 'Tail Trail'
                      : 'Chassis Skin'}
                  </span>

                  {canClaim ? (
                    <button
                      type="button"
                      onClick={() => handleClaim(tier.tier)}
                      className="ob-btn ob-btn-primary !min-h-[32px] !px-3 text-xs"
                    >
                      Claim
                    </button>
                  ) : isClaimed ? (
                    <span className="font-num text-[11px] font-bold text-[#22C55E]">In Locker</span>
                  ) : (
                    <span className="font-num text-[11px] text-[#667385]">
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
