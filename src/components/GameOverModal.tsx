import React from 'react';
import { Trophy, Swords, Coins, RotateCcw, Home, Award } from 'lucide-react';
import { GameMode } from '../types';
import { SnakeAvatar } from './SnakeAvatar';
import { ModeEmblem } from './ui/OrdnancePrimitives';
import { getSnakeAvatarById } from '../utils/snakeAvatars';
import { playRetroButtonClick } from '../utils/audio';

interface GameOverModalProps {
  isOpen: boolean;
  score: number;
  kills: number;
  length: number;
  coinsEarned: number;
  isHighScore: boolean;
  xpEarned?: number;
  gameMode?: GameMode;
  waveReached?: number;
  selectedAvatarId?: string;
  onPlayAgain: () => void;
  onReturnLobby: () => void;
  onOpenLeaderboard?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  score,
  kills,
  length,
  coinsEarned,
  isHighScore,
  xpEarned,
  gameMode,
  waveReached,
  selectedAvatarId = 'angel',
  onPlayAgain,
  onReturnLobby,
  onOpenLeaderboard,
}) => {
  if (!isOpen) return null;
  const avatarDef = getSnakeAvatarById(selectedAvatarId);

  return (
    <div
      id="gameover-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080B]/88 backdrop-blur-sm select-none"
      style={{
        paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
        paddingRight: 'max(12px, env(safe-area-inset-right, 12px))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))',
        paddingLeft: 'max(12px, env(safe-area-inset-left, 12px))',
      }}
    >
      <div className="relative w-full max-w-md ob-panel-solid overflow-hidden flex flex-col max-h-[92dvh] text-[#F1F3F5]">
        {/* Crimson Status Top Rail */}
        <div className="h-[3px] w-full bg-[#E5484D] shrink-0" />

        <div className="p-5 sm:p-6 ob-scroll flex flex-col items-center text-center gap-4">
          {/* Pilot Portrait & Status */}
          <div className="flex flex-col items-center">
            <div className="relative mb-3">
              <SnakeAvatar
                avatarId={selectedAvatarId}
                size={64}
                showGlow={false}
                showBadge={false}
                rounded="xl"
                className="border border-[#3B4758]"
              />
              <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-md bg-[#E5484D] border border-[#0B0F13] flex items-center justify-center text-white">
                <Swords className="w-3.5 h-3.5" />
              </span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wider uppercase text-[#F1F3F5] leading-none">
              ELIMINATED
            </h2>
            <p className="text-xs text-[#98A3B3] mt-1">
              Pilot <strong className="text-[#F1F3F5]">{avatarDef.name}</strong>
              {gameMode === 'horde' && waveReached ? (
                <span className="ml-2 inline-flex items-center gap-1 text-[#F5A623] font-num font-bold">
                  · Wave {waveReached}
                </span>
              ) : null}
            </p>
          </div>

          {/* New Record Banner */}
          {isHighScore && (
            <div className="w-full py-2 px-3 rounded-lg bg-[#F5A623]/15 border border-[#F5A623]/55 text-[#F5A623] font-display text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2">
              <Trophy className="w-4 h-4 shrink-0" />
              <span>NEW PERSONAL RECORD</span>
            </div>
          )}

          {/* After-Action Telemetry Grid */}
          <div className="w-full grid grid-cols-2 gap-2.5">
            <div className="ob-panel-inset p-3 text-left">
              <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3] block">
                FINAL SCORE
              </span>
              <span className="font-num text-xl font-bold text-[#F1F3F5] mt-0.5 block">
                {score.toLocaleString()}
              </span>
            </div>

            <div className="ob-panel-inset p-3 text-left">
              <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3] block">
                ELIMINATIONS
              </span>
              <span className="font-num text-xl font-bold text-[#E5484D] mt-0.5 block">
                {kills}
              </span>
            </div>

            <div className="ob-panel-inset p-3 text-left">
              <span className="font-num text-[10px] font-bold uppercase text-[#98A3B3] block">
                MAX LENGTH
              </span>
              <span className="font-num text-xl font-bold text-[#F1F3F5] mt-0.5 block">
                {length}
              </span>
            </div>

            <div className="ob-panel-inset p-3 text-left border-[#F5A623]/35">
              <span className="font-num text-[10px] font-bold uppercase text-[#F5A623] block">
                CASH EARNED
              </span>
              <span className="font-num text-xl font-bold text-[#F5A623] mt-0.5 flex items-center gap-1">
                <Coins className="w-4 h-4 shrink-0" />+${coinsEarned.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Season Pass XP Row */}
          {typeof xpEarned === 'number' && xpEarned > 0 && (
            <div className="w-full py-2.5 px-3.5 rounded-lg bg-[#1B222C] border border-[#28313E] flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#98A3B3]">
                {gameMode ? <ModeEmblem mode={gameMode} size={18} /> : <Award className="w-4 h-4 text-[#F5A623]" />}
                <span>SEASON PASS XP</span>
              </span>
              <span className="font-num text-sm font-bold text-[#F5A623]">+{xpEarned} XP</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="w-full flex flex-col gap-2 pt-1">
            <button
              id="btn-play-again"
              type="button"
              onClick={() => {
                playRetroButtonClick();
                onPlayAgain();
              }}
              className="ob-btn ob-btn-primary w-full !min-h-[48px] text-base tracking-widest"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>RE-DEPLOY</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              {onOpenLeaderboard && (
                <button
                  id="btn-gameover-leaderboard"
                  type="button"
                  onClick={() => {
                    playRetroButtonClick();
                    onOpenLeaderboard();
                  }}
                  className="ob-btn ob-btn-secondary w-full !min-h-[42px] text-xs"
                >
                  <Trophy className="w-4 h-4 text-[#F5A623] shrink-0" />
                  <span>RANKS</span>
                </button>
              )}

              <button
                id="btn-return-lobby"
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  onReturnLobby();
                }}
                className={`ob-btn ob-btn-secondary w-full !min-h-[42px] text-xs ${
                  onOpenLeaderboard ? '' : 'col-span-2'
                }`}
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>LOBBY</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
