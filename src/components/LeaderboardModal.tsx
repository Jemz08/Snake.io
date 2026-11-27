import React, { useState, useEffect } from 'react';
import { LeaderboardEntry } from '../types';
import {
  getGlobalLeaderboard,
  getDailyLeaderboard,
  getKillsLeaderboard,
} from '../utils/leaderboard';
import { getSkinById } from '../utils/skins';
import { SnakeAvatar } from './SnakeAvatar';
import { Trophy, Flame, Swords, Crown, Calendar } from 'lucide-react';
import { playRetroButtonClick } from '../utils/audio';
import { ModalShell } from './ui/OrdnancePrimitives';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerName?: string;
  currentPlayerName?: string;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  onClose,
  playerName,
  currentPlayerName,
}) => {
  const activePlayerName = currentPlayerName || playerName || 'Viper²';
  const [tab, setTab] = useState<'global' | 'daily' | 'kills'>('global');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (tab === 'global') setEntries(getGlobalLeaderboard());
    else if (tab === 'daily') setEntries(getDailyLeaderboard());
    else setEntries(getKillsLeaderboard());
  }, [isOpen, tab]);

  if (!isOpen) return null;

  const tabs = [
    { id: 'global' as const, label: 'All-Time', icon: Trophy },
    { id: 'daily' as const, label: 'Daily', icon: Calendar },
    { id: 'kills' as const, label: 'Most Kills', icon: Flame },
  ];

  return (
    <ModalShell
      id="leaderboard-modal"
      title="Arena Rankings"
      subtitle="Top pilots across active combat operations"
      icon={<Trophy className="w-5 h-5" />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#98A3B3] truncate">
            Rankings update automatically after each match.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ob-btn ob-btn-secondary !min-h-[36px] !px-4 text-xs shrink-0"
          >
            Close
          </button>
        </div>
      }
    >
      {/* Unified Tab Strip */}
      <div className="flex items-center gap-2 px-4 sm:px-5 py-2.5 border-b border-[#28313E] bg-[#0F1319] ob-scroll-x shrink-0">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              id={`tab-leaderboard-${t.id}`}
              type="button"
              onClick={() => {
                playRetroButtonClick();
                setTab(t.id);
              }}
              className={`ob-btn !min-h-[36px] !px-3.5 text-xs shrink-0 ${
                active ? 'ob-btn-primary' : 'ob-btn-ghost'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Rankings List */}
      <div className="p-4 sm:p-5 ob-scroll scrollbar-thin space-y-2 flex-1">
        {entries.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#98A3B3]">
            No arena records logged yet.
          </div>
        ) : (
          entries.map((entry, idx) => {
            const skin = getSkinById(entry.skinId);
            const isUser =
              entry.isPlayer || entry.name.toLowerCase() === activePlayerName.toLowerCase();

            return (
              <div
                key={`${entry.name}-${entry.rank}-${idx}`}
                className={`flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl border transition-colors ${
                  isUser
                    ? 'bg-[#1D1810] border-[#F5A623]'
                    : 'bg-[#141921] border-[#28313E]'
                }`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center font-num font-bold text-xs shrink-0">
                    {entry.rank === 1 ? (
                      <div className="w-full h-full rounded-lg bg-[#F5A623] text-[#0B0F13] flex items-center justify-center">
                        <Crown className="w-4 h-4" />
                      </div>
                    ) : entry.rank === 2 ? (
                      <div className="w-full h-full rounded-lg bg-[#CBD5E1] text-[#0B0F13] flex items-center justify-center">
                        2
                      </div>
                    ) : entry.rank === 3 ? (
                      <div className="w-full h-full rounded-lg bg-[#B45309] text-white flex items-center justify-center">
                        3
                      </div>
                    ) : (
                      <span className="text-[#98A3B3]">#{entry.rank}</span>
                    )}
                  </div>

                  <SnakeAvatar
                    avatarId={skin.archetype === 'blackhole' || skin.archetype === 'phantom' ? 'void' : skin.archetype}
                    size={30}
                    showBadge={false}
                    showGlow={false}
                    rounded="xl"
                    className="shrink-0"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`font-display font-bold text-sm uppercase tracking-wide truncate ${
                          isUser ? 'text-[#F5A623]' : 'text-[#F1F3F5]'
                        }`}
                      >
                        {entry.name}
                      </span>
                      {isUser && (
                        <span className="px-1.5 py-0.5 rounded bg-[#F5A623]/20 border border-[#F5A623]/50 font-num text-[10px] font-bold text-[#F5A623] shrink-0">
                          YOU
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#98A3B3] block truncate">
                      {skin.name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:gap-5 text-right shrink-0">
                  <div>
                    <span className="font-num text-[10px] text-[#98A3B3] uppercase block leading-none">
                      Score
                    </span>
                    <span className="font-num text-sm font-bold text-[#F5A623] mt-0.5 block">
                      {entry.score.toLocaleString()}
                    </span>
                  </div>

                  <div className="w-12 sm:w-14">
                    <span className="font-num text-[10px] text-[#98A3B3] uppercase block leading-none">
                      Kills
                    </span>
                    <span className="font-num text-sm font-bold text-[#E5484D] mt-0.5 inline-flex items-center justify-end gap-1">
                      <Swords className="w-3 h-3 shrink-0" />
                      {entry.kills}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </ModalShell>
  );
};
