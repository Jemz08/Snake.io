import React from 'react';
import { PlayerProfile } from '../types';
import { evaluateMasteryBadges } from '../utils/progression';
import { Award, Check, Lock, Crosshair, Trophy, Shield, Zap, Coins, Flame } from 'lucide-react';
import { ModalShell } from './ui/OrdnancePrimitives';

interface MasteryModalProps {
  profile: PlayerProfile;
  onClose: () => void;
}

const BadgeGlyph: React.FC<{ id: string; unlocked: boolean }> = ({ id, unlocked }) => {
  const cls = `w-4 h-4 ${unlocked ? 'text-[#E8A32A]' : 'text-[#6B7687]'}`;
  switch (id) {
    case 'sharpshooter':
      return <Crosshair className={cls} strokeWidth={1.75} />;
    case 'apex_predator':
      return <Trophy className={cls} strokeWidth={1.75} />;
    case 'titan':
      return <Shield className={cls} strokeWidth={1.75} />;
    case 'wave_slayer':
      return <Flame className={cls} strokeWidth={1.75} />;
    case 'high_roller':
      return <Coins className={cls} strokeWidth={1.75} />;
    default:
      return <Zap className={cls} strokeWidth={1.75} />;
  }
};

export const MasteryModal: React.FC<MasteryModalProps> = ({ profile, onClose }) => {
  const badges = evaluateMasteryBadges(profile);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <ModalShell
      title="Pilot mastery"
      badge={`${unlockedCount}/${badges.length}`}
      icon={<Award className="w-4 h-4" strokeWidth={1.75} />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
    >
      <div className="p-4 sm:p-5 ob-scroll scrollbar-thin grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
        {badges.map((badge) => {
          const ratio = Math.min(1, badge.progress / badge.maxProgress);
          const percent = Math.floor(ratio * 100);

          return (
            <div
              key={badge.id}
              className={`relative p-4 rounded-lg border flex flex-col justify-between gap-3 overflow-hidden ${
                badge.unlocked
                  ? 'border-[#E8A32A]/55 bg-[#19202B]'
                  : 'border-[rgba(232,238,246,0.08)] bg-[#11161E]'
              }`}
            >
              {badge.unlocked && (
                <span className="absolute inset-y-0 left-0 w-0.5 bg-[#E8A32A]" aria-hidden="true" />
              )}

              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-md bg-[#0A0D12] border border-[rgba(232,238,246,0.08)] flex items-center justify-center shrink-0">
                      <BadgeGlyph id={badge.id} unlocked={badge.unlocked} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-[#6B7687] block">
                        {badge.category}
                      </span>
                      <h3 className="text-sm font-medium text-[#EEF2F7] truncate">
                        {badge.name}
                      </h3>
                    </div>
                  </div>

                  {badge.unlocked ? (
                    <span className="text-[11px] font-medium text-[#38B778] flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Earned</span>
                    </span>
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#6B7687] shrink-0 mt-1" strokeWidth={1.75} />
                  )}
                </div>

                <p className="text-xs text-[#99A4B3] leading-relaxed">{badge.description}</p>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-[#6B7687] mb-1.5">
                  <span>Progress</span>
                  <span className="font-num text-[#99A4B3]">
                    {badge.progress.toLocaleString()} / {badge.maxProgress.toLocaleString()} ({percent}%)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#0A0D12] overflow-hidden border border-[rgba(232,238,246,0.08)]">
                  <div
                    className="h-full w-full origin-left transition-transform duration-300"
                    style={{
                      transform: `scaleX(${ratio})`,
                      backgroundColor: badge.unlocked ? '#38B778' : '#E8A32A',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
};
