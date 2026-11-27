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
    const cls = 'w-4 h-4 text-[#F5A623]';
    switch (name) {
      case 'Swords':
        return <Swords className={cls} />;
      case 'Crosshair':
        return <Crosshair className={cls} />;
      case 'Coins':
        return <Coins className={cls} />;
      case 'Zap':
        return <Zap className={cls} />;
      case 'Maximize':
        return <Maximize className={cls} />;
      case 'Trophy':
        return <Trophy className={cls} />;
      default:
        return <Target className={cls} />;
    }
  };

  return (
    <ModalShell
      id="daily-missions-modal"
      title="Daily Contracts"
      subtitle="Complete objectives to earn cash bounties"
      badge={`${completedCount}/${missions.length}`}
      icon={<Target className="w-5 h-5" />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      headerRight={
        <div
          className="hidden xs:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#141921] border border-[#28313E] font-num text-xs text-[#98A3B3]"
          title="Time until daily reset"
        >
          <Clock className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
          <span>
            {String(timeLeft.hours).padStart(2, '0')}:
            {String(timeLeft.minutes).padStart(2, '0')}:
            {String(timeLeft.seconds).padStart(2, '0')}
          </span>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="font-num text-[11px] text-[#98A3B3] truncate">
            Resets at midnight ({String(timeLeft.hours).padStart(2, '0')}h {String(timeLeft.minutes).padStart(2, '0')}m)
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
      <div className="p-4 sm:p-5 ob-scroll scrollbar-thin space-y-2.5 flex-1">
        {missions.map((mission) => {
          const isCompleted = mission.current >= mission.target;
          const progressRatio = Math.min(1, mission.current / mission.target);

          return (
            <div
              key={mission.id}
              className={`p-3.5 rounded-xl border transition-colors ${
                mission.isClaimed
                  ? 'bg-[#0E1218] border-[#222A36] opacity-60'
                  : isCompleted
                  ? 'bg-[#121D18] border-[#22C55E]/50'
                  : 'bg-[#141921] border-[#28313E]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-lg bg-[#0B0F13] border border-[#28313E] flex items-center justify-center shrink-0">
                    {renderIcon(mission.iconName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-display text-sm sm:text-base font-bold uppercase tracking-wide text-[#F1F3F5] truncate">
                        {mission.title}
                      </span>
                      {mission.isClaimed && (
                        <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-num text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> CLAIMED
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#98A3B3] leading-snug mt-0.5">
                      {mission.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 ml-auto">
                  <div className="text-right">
                    <span className="font-num text-[10px] text-[#98A3B3] uppercase block leading-none">
                      Bounty
                    </span>
                    <span className="font-num text-sm font-bold text-[#F5A623] inline-flex items-center gap-1 mt-0.5">
                      <Coins className="w-3.5 h-3.5 shrink-0" />+${mission.rewardCash}
                    </span>
                  </div>

                  {!mission.isClaimed && isCompleted ? (
                    <button
                      type="button"
                      onClick={() => handleClaim(mission.id)}
                      className="ob-btn ob-btn-primary !min-h-[36px] !px-4 text-xs"
                    >
                      Claim
                    </button>
                  ) : !mission.isClaimed ? (
                    <div className="px-2.5 py-1.5 rounded-lg bg-[#0B0F13] border border-[#28313E] font-num text-xs font-bold text-[#98A3B3]">
                      {mission.current}/{mission.target}
                    </div>
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-[#22C55E]" />
                  )}
                </div>
              </div>

              {!mission.isClaimed && (
                <div className="mt-3 w-full h-1.5 bg-[#0B0F13] rounded-full overflow-hidden border border-[#222A36]">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${progressRatio * 100}%`,
                      backgroundColor: isCompleted ? '#22C55E' : '#F5A623',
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
