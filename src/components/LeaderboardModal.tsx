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
    { id: 'global' as const, label: 'All-time', icon: Trophy },
    { id: 'daily' as const, label: 'Daily', icon: Calendar },
    { id: 'kills' as const, label: 'Most kills', icon: Flame },
  ];

  return (
    <ModalShell
      id="leaderboard-modal"
      title="Rankings"
      icon={<Trophy className="w-4 h-4" strokeWidth={1.75} />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
    >
      {/* Unified Tab Strip */}
      <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2 border-b border-[rgba(232,238,246,0.08)] bg-[#0E1219] ob-scroll-x shrink-0">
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
              className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#19202B] text-[#EEF2F7] border border-[rgba(232,238,246,0.16)]'
                  : 'text-[#99A4B3] border border-transparent hover:text-[#EEF2F7]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Rankings List */}
      <div className="p-4 sm:p-5 ob-scroll scrollbar-thin space-y-2 flex-1">
        {entries.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#6B7687]">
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
                className={`relative flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border transition-colors overflow-hidden ${
                  isUser
                    ? 'bg-[#19202B] border-[#E8A32A]/65'
                    : 'bg-[#11161E] border-[rgba(232,238,246,0.08)]'
                }`}
              >
                {isUser && (
                  <span className="absolute inset-y-0 left-0 w-0.5 bg-[#E8A32A]" aria-hidden="true" />
                )}

                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-md flex items-center justify-center font-num font-medium text-xs shrink-0">
                    {entry.rank === 1 ? (
                      <div className="w-full h-full rounded-md bg-[#E8A32A] text-[#0A0D12] flex items-center justify-center">
                        <Crown className="w-3.5 h-3.5" strokeWidth={2} />
                      </div>
                    ) : entry.rank === 2 ? (
                      <div className="w-full h-full rounded-md bg-[#CBD5E1] text-[#0A0D12] flex items-center justify-center">
                        2
                      </div>
                    ) : entry.rank === 3 ? (
                      <div className="w-full h-full rounded-md bg-[#B07A48] text-[#0A0D12] flex items-center justify-center">
                        3
                      </div>
                    ) : (
                      <span className="text-[#6B7687]">#{entry.rank}</span>
                    )}
                  </div>

                  <SnakeAvatar
                    avatarId={skin.archetype === 'blackhole' ? 'void' : skin.archetype}
                    size={32}
                    showBorder={false}
                    showBadge={false}
                    showGlow={false}
                    rounded="lg"
                    className="bg-[#0A0D12] border border-[rgba(232,238,246,0.08)] shrink-0"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-sm font-medium truncate ${
                          isUser ? 'text-[#E8A32A]' : 'text-[#EEF2F7]'
                        }`}
                      >
                        {entry.name}
                      </span>
                      {isUser && (
                        <span className="text-[11px] font-medium text-[#E8A32A] shrink-0">
                          · You
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#6B7687] block truncate">
                      {skin.name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 sm:gap-5 text-right shrink-0">
                  <div>
                    <span className="text-[11px] text-[#6B7687] block leading-none">
                      Score
                    </span>
                    <span className="font-num text-sm font-medium text-[#EEF2F7] mt-0.5 block">
                      {entry.score.toLocaleString()}
                    </span>
                  </div>

                  <div className="w-12 sm:w-14">
                    <span className="text-[11px] text-[#6B7687] block leading-none">
                      Kills
                    </span>
                    <span className="font-num text-sm font-medium text-[#E04F54] mt-0.5 inline-flex items-center justify-end gap-1">
                      <Swords className="w-3 h-3 shrink-0" strokeWidth={1.75} />
                      <span>{entry.kills}</span>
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
