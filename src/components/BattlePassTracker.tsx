import React, { useMemo, useRef } from 'react';
import { PlayerProfile, BattlePassTier } from '../types';
import { BATTLE_PASS_TIERS, getBattlePassLevel, XP_PER_TIER } from '../utils/progression';
import {
  Trophy,
  ChevronRight,
  ChevronLeft,
  Gift,
  Check,
  Lock,
  Coins,
  Sparkles,
  Shield,
} from 'lucide-react';
import { playRetroButtonClick, playCashSound, playRetroVictoryFanfare } from '../utils/audio';

interface BattlePassTrackerProps {
  profile: PlayerProfile;
  onOpenPass: () => void;
  onUpdateProfile?: (updated: Partial<PlayerProfile>) => void;
}

const RewardTypeGlyph: React.FC<{ type: BattlePassTier['rewardType']; active?: boolean }> = ({
  type,
  active,
}) => {
  const color = active ? 'text-[#F5A623]' : 'text-[#98A3B3]';
  if (type === 'coins') return <Coins className={`w-4 h-4 ${color}`} />;
  if (type === 'trail') return <Sparkles className={`w-4 h-4 ${color}`} />;
  return <Shield className={`w-4 h-4 ${color}`} />;
};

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
  const trackRef = useRef<HTMLDivElement>(null);

  const nextTierDef = BATTLE_PASS_TIERS.find((t) => t.tier === status.currentTier + 1);

  const unclaimedTiers = useMemo(
    () =>
      BATTLE_PASS_TIERS.filter(
        (t) => t.tier <= status.currentTier && !claimedTiers.includes(t.tier)
      ),
    [status.currentTier, claimedTiers]
  );
  const unclaimedCount = unclaimedTiers.length;

  const handleClaimTier = (e: React.MouseEvent, tierNum: number) => {
    e.stopPropagation();
    if (!onUpdateProfile) {
      onOpenPass();
      return;
    }
    const tierDef = BATTLE_PASS_TIERS.find((t) => t.tier === tierNum);
    if (!tierDef || tierNum > status.currentTier || claimedTiers.includes(tierNum)) return;

    if (tierNum === 15 || tierDef.rewardType === 'skin') {
      playRetroVictoryFanfare();
    } else {
      playCashSound();
    }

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

  const scrollTrack = (direction: 'left' | 'right', e: React.MouseEvent) => {
    e.stopPropagation();
    playRetroButtonClick();
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: direction === 'left' ? -190 : 190, behavior: 'smooth' });
    }
  };

  return (
    <section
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
      className="group w-full ob-panel p-3 transition-colors hover:border-[#3B4758] cursor-pointer select-none shrink-0"
      title="Open Season Pass"
    >
      {/* Header Row — wraps gracefully on compact phones */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#1B222C] border border-[#333F50] flex items-center justify-center shrink-0 text-[#F5A623]">
            <Trophy className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-extrabold uppercase tracking-wide text-[#F1F3F5] leading-none">
                SEASON PASS
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#1B222C] border border-[#28313E] font-num text-[10px] font-bold text-[#98A3B3] leading-none">
                TIER {status.currentTier}/15
              </span>
            </div>
            <p className="font-num text-[11px] text-[#98A3B3] truncate mt-0.5">
              {status.isMaxTier
                ? 'All 15 tiers unlocked'
                : `${status.xpIntoCurrentTier.toLocaleString()} / ${XP_PER_TIER.toLocaleString()} XP`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {unclaimedCount > 0 ? (
            <button
              type="button"
              onClick={handleClaimAll}
              className="ob-btn ob-btn-primary !min-h-[34px] !px-3 text-xs"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>CLAIM ({unclaimedCount})</span>
            </button>
          ) : (
            <span className="font-num text-[11px] text-[#98A3B3] hidden xs:inline">
              {nextTierDef ? `Next: ${nextTierDef.rewardName.replace(/★/g, '').trim()}` : 'MAX'}
            </span>
          )}
          <span className="w-7 h-7 rounded-md bg-[#1B222C] border border-[#28313E] flex items-center justify-center text-[#98A3B3] group-hover:text-[#F5A623] transition-colors">
            <ChevronRight className="w-4 h-4" />
          </span>
        </div>
      </div>

      {/* Crisp Segmented XP Bar */}
      <div className="relative w-full h-2 rounded-full bg-[#090C10] border border-[#222A36] overflow-hidden mb-2.5">
        <div
          className="h-full bg-[#F5A623] transition-all duration-300"
          style={{ width: `${Math.max(4, status.percentToNextTier)}%` }}
        />
        <div className="absolute inset-y-0 left-1/4 w-px bg-[#0B0F13]/70 pointer-events-none" />
        <div className="absolute inset-y-0 left-2/4 w-px bg-[#0B0F13]/70 pointer-events-none" />
        <div className="absolute inset-y-0 left-3/4 w-px bg-[#0B0F13]/70 pointer-events-none" />
      </div>

      {/* Horizontal Milestone Track */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => scrollTrack('left', e)}
          aria-label="Scroll tiers left"
          className="w-7 h-12 rounded-lg bg-[#1B222C] border border-[#28313E] text-[#98A3B3] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <div
          ref={trackRef}
          className="flex items-center gap-1.5 ob-scroll-x flex-1 min-w-0 py-0.5"
        >
          {BATTLE_PASS_TIERS.map((tier) => {
            const isUnlocked = tier.tier <= status.currentTier;
            const isClaimed = claimedTiers.includes(tier.tier);
            const isReadyToClaim = isUnlocked && !isClaimed;
            const isCurrentTarget = tier.tier === status.currentTier + 1;

            return (
              <div
                key={tier.tier}
                onClick={(e) => {
                  if (isReadyToClaim) handleClaimTier(e, tier.tier);
                }}
                className={`shrink-0 w-[68px] rounded-lg border px-1.5 py-1.5 flex flex-col items-center gap-1 transition-colors ${
                  isReadyToClaim
                    ? 'bg-[#F5A623]/15 border-[#F5A623] text-[#F1F3F5] cursor-pointer'
                    : isClaimed
                    ? 'bg-[#121B17] border-[#22C55E]/40 text-[#98A3B3]'
                    : isCurrentTarget
                    ? 'bg-[#1B222C] border-[#F5A623]/45 text-[#F1F3F5]'
                    : 'bg-[#0E1218] border-[#222A36] text-[#667385]'
                }`}
                title={`Tier ${tier.tier}: ${tier.rewardName} (${tier.requiredXp.toLocaleString()} XP)`}
              >
                <div className="w-full flex items-center justify-between">
                  <span className="font-num text-[10px] font-bold leading-none">T{tier.tier}</span>
                  {isClaimed ? (
                    <Check className="w-3 h-3 text-[#22C55E]" />
                  ) : isReadyToClaim ? (
                    <span className="w-2 h-2 rounded-full bg-[#F5A623]" />
                  ) : (
                    <Lock className="w-2.5 h-2.5 text-[#526071]" />
                  )}
                </div>

                <RewardTypeGlyph type={tier.rewardType} active={isReadyToClaim || isCurrentTarget} />

                <span
                  className={`w-full text-center font-num text-[10px] font-bold leading-none truncate ${
                    isReadyToClaim
                      ? 'text-[#F5A623]'
                      : isClaimed
                      ? 'text-[#22C55E]'
                      : 'text-[#98A3B3]'
                  }`}
                >
                  {isReadyToClaim
                    ? 'CLAIM'
                    : isClaimed
                    ? 'DONE'
                    : tier.rewardType === 'coins'
                    ? `$${tier.rewardValue}`
                    : tier.rewardType.toUpperCase()}
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={(e) => scrollTrack('right', e)}
          aria-label="Scroll tiers right"
          className="w-7 h-12 rounded-lg bg-[#1B222C] border border-[#28313E] text-[#98A3B3] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
