import React, { useMemo } from 'react';
import { PlayerProfile } from '../types';
import { BATTLE_PASS_TIERS, getBattlePassLevel, XP_PER_TIER } from '../utils/progression';
import { Trophy, ChevronRight, Gift } from 'lucide-react';
import { playRetroVictoryFanfare } from '../utils/audio';

interface BattlePassTrackerProps {
  profile: PlayerProfile;
  onOpenPass: () => void;
  onUpdateProfile?: (updated: Partial<PlayerProfile>) => void;
}

/**
 * Compact Season Pass strip — replaces the bulky multi-row dashboard card with a
 * single-row 40px progress bar that opens the full 15-tier Pass modal on tap and
 * offers 1-tap Claim whenever rewards are ready.
 */
export const BattlePassTracker: React.FC<BattlePassTrackerProps> = ({
  profile,
  onOpenPass,
  onUpdateProfile,
}) => {
  const xp = profile.battlePassXp || 0;
  const claimedTiers = useMemo(
    () => profile.claimedBattlePassTiers || profile.claimedPassTiers || [],
    [profile.claimedBattlePassTiers, profile.claimedPassTiers]
  );
  const status = getBattlePassLevel(xp);

  const unclaimedTiers = useMemo(
    () =>
      BATTLE_PASS_TIERS.filter(
        (t) => t.tier <= status.currentTier && !claimedTiers.includes(t.tier)
      ),
    [status.currentTier, claimedTiers]
  );
  const unclaimedCount = unclaimedTiers.length;

  const handleClaimAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onUpdateProfile) {
      onOpenPass();
      return;
    }

    let bonusCoins = 0;
    const newTrails = [...(profile.unlockedTrailIds || ['none'])];
    const newSkins = [...(profile.unlockedSkinIds || ['cyber-viper'])];
    const newClaimed = [...claimedTiers];

    for (const tierDef of unclaimedTiers) {
      newClaimed.push(tierDef.tier);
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

    playRetroVictoryFanfare();
    onUpdateProfile({
      coins: (profile.coins || 0) + bonusCoins,
      unlockedTrailIds: newTrails as any,
      unlockedTrails: newTrails as any,
      unlockedSkinIds: newSkins,
      claimedBattlePassTiers: newClaimed,
      claimedPassTiers: newClaimed,
    });
  };

  const fillScale = Math.max(0.02, Math.min(1, status.percentToNextTier / 100));

  return (
    <div
      id="battle-pass-tracker"
      onClick={onOpenPass}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenPass();
        }
      }}
      className="group w-full h-10 px-3 rounded-lg bg-[#11161E]/84 border border-[rgba(232,238,246,0.08)] hover:border-[rgba(232,238,246,0.18)] flex items-center gap-3 cursor-pointer select-none transition-colors duration-150 shrink-0"
      title="Open Season Pass"
    >
      <Trophy className="w-4 h-4 text-[#99A4B3] group-hover:text-[#EEF2F7] shrink-0 transition-colors" strokeWidth={1.75} />

      <div className="flex items-center gap-2 shrink-0">
        <span className="text-xs font-medium text-[#EEF2F7]">Season pass</span>
        <span className="font-num text-xs text-[#99A4B3]">
          Tier {status.currentTier}/15
        </span>
      </div>

      {/* GPU-scaled hairline XP progress track */}
      <div className="flex-1 min-w-[48px] h-1.5 rounded-full bg-[#0A0D12] overflow-hidden border border-[rgba(232,238,246,0.06)]">
        <div
          className="h-full w-full bg-[#E8A32A] origin-left transition-transform duration-300"
          style={{ transform: `scaleX(${fillScale})` }}
        />
      </div>

      <span className="hidden sm:inline font-num text-[11px] text-[#6B7687] shrink-0">
        {status.isMaxTier
          ? 'Complete'
          : `${status.xpIntoCurrentTier.toLocaleString()}/${XP_PER_TIER.toLocaleString()}`}
      </span>

      {unclaimedCount > 0 ? (
        <button
          type="button"
          onClick={handleClaimAll}
          className="ob-btn ob-btn-primary h-7 px-2.5 text-xs shrink-0"
        >
          <Gift className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>Claim ({unclaimedCount})</span>
        </button>
      ) : (
        <ChevronRight className="w-4 h-4 text-[#6B7687] group-hover:text-[#EEF2F7] shrink-0 transition-colors" strokeWidth={1.75} />
      )}
    </div>
  );
};
