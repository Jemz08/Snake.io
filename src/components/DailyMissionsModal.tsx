import React, { useState, useEffect } from 'react';
import { DailyMission } from '../types';
import {
  getDailyMissions,
  claimMission,
  getTimeUntilNextReset,
} from '../utils/missions';
import {
  Target,
  Coins,
  CheckCircle2,
  Clock,
  Swords,
  Crosshair,
  Zap,
  Maximize,
  Trophy,
} from 'lucide-react';
import { playCashSound } from '../utils/audio';
import { ModalShell } from './ui/OrdnancePrimitives';

interface DailyMissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClaimReward: (cash: number) => void;
}

export const DailyMissionsModal: React.FC<DailyMissionsModalProps> = ({
  isOpen,
  onClose,
  onClaimReward,
}) => {
  const [missions, setMissions] = useState<DailyMission[]>([]);
  const [timeLeft, setTimeLeft] = useState(getTimeUntilNextReset());

  useEffect(() => {
    if (isOpen) {
      setMissions(getDailyMissions());
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setTimeLeft(getTimeUntilNextReset());
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  const handleClaim = (missionId: string) => {
    const res = claimMission(missionId);
    if (res.success && res.cashReward > 0) {
      playCashSound();
      onClaimReward(res.cashReward);
      setMissions(getDailyMissions());
    }
  };

  if (!isOpen) return null;

  const completedCount = missions.filter((m) => m.current >= m.target).length;

  const renderIcon = (name: string) => {
    const cls = 'w-4 h-4 text-[#99A4B3]';
    switch (name) {
      case 'Swords':
        return <Swords className={cls} strokeWidth={1.75} />;
      case 'Crosshair':
        return <Crosshair className={cls} strokeWidth={1.75} />;
      case 'Coins':
        return <Coins className={cls} strokeWidth={1.75} />;
      case 'Zap':
        return <Zap className={cls} strokeWidth={1.75} />;
      case 'Maximize':
        return <Maximize className={cls} strokeWidth={1.75} />;
      case 'Trophy':
        return <Trophy className={cls} strokeWidth={1.75} />;
      default:
        return <Target className={cls} strokeWidth={1.75} />;
    }
  };

  return (
    <ModalShell
      id="daily-missions-modal"
      title="Daily contracts"
      badge={`${completedCount}/${missions.length}`}
      icon={<Target className="w-4 h-4" strokeWidth={1.75} />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      headerRight={
        <div
          className="hidden xs:flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-[#19202B] border border-[rgba(232,238,246,0.08)] font-num text-xs text-[#99A4B3]"
          title="Time until daily reset"
        >
          <Clock className="w-3.5 h-3.5 text-[#6B7687] shrink-0" strokeWidth={1.75} />
          <span>
            {String(timeLeft.hours).padStart(2, '0')}:
            {String(timeLeft.minutes).padStart(2, '0')}:
            {String(timeLeft.seconds).padStart(2, '0')}
          </span>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="font-num text-xs text-[#6B7687] truncate">
            Resets in {String(timeLeft.hours).padStart(2, '0')}h {String(timeLeft.minutes).padStart(2, '0')}m
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ob-btn ob-btn-secondary !h-9 !px-4 text-xs shrink-0"
          >
            Done
          </button>
        </div>
      }
    >
      <div className="p-4 sm:p-5 ob-scroll scrollbar-thin space-y-2.5 flex-1">
        {missions.map((mission) => {
          const isCompleted = mission.current >= mission.target;
          const progressRatio = Math.min(1, mission.current / mission.target);
          const canClaim = !mission.isClaimed && isCompleted;

          return (
            <div
              key={mission.id}
              className={`relative p-3.5 rounded-lg border transition-colors overflow-hidden ${
                mission.isClaimed
                  ? 'bg-[#0E1219] border-[rgba(232,238,246,0.06)] opacity-60'
                  : canClaim
                  ? 'bg-[#19202B] border-[rgba(56,183,120,0.45)]'
                  : 'bg-[#11161E] border-[rgba(232,238,246,0.08)]'
              }`}
            >
              {canClaim && (
                <span className="absolute inset-y-0 left-0 w-0.5 bg-[#38B778]" aria-hidden="true" />
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-md bg-[#0A0D12] border border-[rgba(232,238,246,0.08)] flex items-center justify-center shrink-0">
                    {renderIcon(mission.iconName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-medium text-[#EEF2F7] truncate">
                        {mission.title}
                      </span>
                      {mission.isClaimed && (
                        <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-[#38B778]">
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Claimed</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#99A4B3] leading-snug mt-0.5">
                      {mission.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 ml-auto">
                  <div className="text-right">
                    <span className="text-[11px] text-[#6B7687] block leading-none">
                      Bounty
                    </span>
                    <span className="font-num text-sm font-medium text-[#E8A32A] inline-flex items-center gap-1 mt-0.5">
                      <Coins className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                      <span>+${mission.rewardCash}</span>
                    </span>
                  </div>

                  {canClaim ? (
                    <button
                      type="button"
                      onClick={() => handleClaim(mission.id)}
                      className="ob-btn ob-btn-primary chamfer-sm !h-9 !px-4 text-xs"
                    >
                      Claim
                    </button>
                  ) : !mission.isClaimed ? (
                    <div className="px-2.5 py-1.5 rounded-md bg-[#0A0D12] border border-[rgba(232,238,246,0.08)] font-num text-xs font-medium text-[#99A4B3]">
                      {mission.current}/{mission.target}
                    </div>
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-[#38B778]" strokeWidth={1.75} />
                  )}
                </div>
              </div>

              {!mission.isClaimed && (
                <div className="mt-3 w-full h-1.5 bg-[#0A0D12] rounded-full overflow-hidden border border-[rgba(232,238,246,0.08)]">
                  <div
                    className="h-full w-full origin-left transition-transform duration-300"
                    style={{
                      transform: `scaleX(${progressRatio})`,
                      backgroundColor: isCompleted ? '#38B778' : '#E8A32A',
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
};
