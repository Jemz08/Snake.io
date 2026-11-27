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
  const cls = `w-5 h-5 ${unlocked ? 'text-[#F5A623]' : 'text-[#667385]'}`;
  switch (id) {
    case 'sharpshooter':
      return <Crosshair className={cls} />;
    case 'apex_predator':
      return <Trophy className={cls} />;
    case 'titan':
      return <Shield className={cls} />;
    case 'wave_slayer':
      return <Flame className={cls} />;
    case 'high_roller':
      return <Coins className={cls} />;
    default:
      return <Zap className={cls} />;
  }
};

export const MasteryModal: React.FC<MasteryModalProps> = ({ profile, onClose }) => {
  const badges = evaluateMasteryBadges(profile);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <ModalShell
      title="Pilot Mastery"
      subtitle="Combat insignia earned across arena operations"
      badge={`${unlockedCount}/${badges.length}`}
      icon={<Award className="w-5 h-5" />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#98A3B3] truncate">
            Progress updates automatically after each match.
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
        {badges.map((badge) => {
          const percent = Math.min(100, Math.floor((badge.progress / badge.maxProgress) * 100));

          return (
            <div
              key={badge.id}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                badge.unlocked
                  ? 'border-[#F5A623]/60 bg-[#1D1810]'
                  : 'border-[#28313E] bg-[#141921]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#0B0F13] border border-[#28313E] flex items-center justify-center shrink-0">
                      <BadgeGlyph id={badge.id} unlocked={badge.unlocked} />
                    </div>
                    <div className="min-w-0">
                      <span className="font-num text-[10px] font-bold uppercase text-[#F5A623] block">
                        {badge.category}
                      </span>
                      <h3 className="font-display text-sm font-bold uppercase text-[#F1F3F5] truncate">
                        {badge.name}
                      </h3>
                    </div>
                  </div>

                  {badge.unlocked ? (
                    <span className="px-2 py-0.5 rounded bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-num text-[10px] font-bold flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3" /> EARNED
                    </span>
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#667385] shrink-0 mt-1" />
                  )}
                </div>

                <p className="text-xs text-[#98A3B3] leading-relaxed">{badge.description}</p>
              </div>

              <div>
                <div className="flex items-center justify-between font-num text-[11px] text-[#98A3B3] mb-1.5">
                  <span>PROGRESS</span>
                  <span>
                    {badge.progress.toLocaleString()} / {badge.maxProgress.toLocaleString()} ({percent}%)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#0B0F13] overflow-hidden border border-[#222A36]">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${percent}%`,
                      backgroundColor: badge.unlocked ? '#22C55E' : '#F5A623',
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
