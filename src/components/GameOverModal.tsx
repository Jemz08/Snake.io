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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080C]/86 backdrop-blur-sm select-none ui-modal-backdrop"
      style={{
        paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
        paddingRight: 'max(12px, env(safe-area-inset-right, 12px))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))',
        paddingLeft: 'max(12px, env(safe-area-inset-left, 12px))',
      }}
    >
      <div className="relative w-full max-w-md ob-panel-solid overflow-hidden flex flex-col max-h-[92dvh] text-[#EEF2F7] ui-modal-dialog">
        {/* Crimson Status Top Edge */}
        <div className="h-[2px] w-full bg-[#E04F54] shrink-0" />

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
                className="bg-[#0A0D12] border border-[rgba(232,238,246,0.12)]"
              />
              <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-md bg-[#E04F54] border border-[#0A0D12] flex items-center justify-center text-white">
                <Swords className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
            </div>

            <h2 className="text-2xl font-semibold text-[#EEF2F7] leading-tight">
              Eliminated
            </h2>
            <p className="text-xs text-[#99A4B3] mt-1">
              Pilot <span className="text-[#EEF2F7] font-medium">{avatarDef.name}</span>
              {gameMode === 'horde' && waveReached ? (
                <span className="ml-2 font-num text-[#E8A32A]">
                  · Wave {waveReached}
                </span>
              ) : null}
            </p>
          </div>

          {/* Personal Record Strip */}
          {isHighScore && (
            <div className="w-full py-2 px-3 rounded-lg bg-[#E8A32A]/12 border border-[#E8A32A]/40 text-[#E8A32A] text-xs font-medium flex items-center justify-center gap-2">
              <Trophy className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>New personal best</span>
            </div>
          )}

          {/* After-Action Telemetry — Single Split Panel (No 4-Card Stack) */}
          <div className="w-full rounded-lg bg-[#0E1219] border border-[rgba(232,238,246,0.08)] grid grid-cols-2 divide-x divide-y divide-[rgba(232,238,246,0.08)] overflow-hidden text-left">
            <div className="p-3.5">
              <span className="text-xs text-[#6B7687] block">Final score</span>
              <span className="font-num text-xl font-medium text-[#EEF2F7] mt-0.5 block">
                {score.toLocaleString()}
              </span>
            </div>

            <div className="p-3.5">
              <span className="text-xs text-[#6B7687] block">Eliminations</span>
              <span className="font-num text-xl font-medium text-[#E04F54] mt-0.5 block">
                {kills}
              </span>
            </div>

            <div className="p-3.5">
              <span className="text-xs text-[#6B7687] block">Max length</span>
              <span className="font-num text-xl font-medium text-[#EEF2F7] mt-0.5 block">
                {length}
              </span>
            </div>

            <div className="p-3.5">
              <span className="text-xs text-[#99A4B3] block">Cash earned</span>
              <span className="font-num text-xl font-medium text-[#E8A32A] mt-0.5 flex items-center gap-1">
                <Coins className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>+${coinsEarned.toLocaleString()}</span>
              </span>
            </div>
          </div>

          {/* Season Pass XP Row */}
          {typeof xpEarned === 'number' && xpEarned > 0 && (
            <div className="w-full py-2.5 px-3.5 rounded-lg bg-[#19202B] border border-[rgba(232,238,246,0.08)] flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-medium text-[#99A4B3]">
                {gameMode ? (
                  <ModeEmblem mode={gameMode} size={18} />
                ) : (
                  <Award className="w-4 h-4 text-[#99A4B3]" strokeWidth={1.75} />
                )}
                <span>Season pass XP</span>
              </span>
              <span className="font-num text-sm font-medium text-[#E8A32A]">+{xpEarned} XP</span>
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
              className="ob-btn ob-btn-primary chamfer-md w-full !h-12 text-base"
            >
              <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>Re-deploy</span>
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
                  className="ob-btn ob-btn-secondary w-full !h-10 text-xs"
                >
                  <Trophy className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                  <span>Rankings</span>
                </button>
              )}

              <button
                id="btn-return-lobby"
                type="button"
                onClick={() => {
                  playRetroButtonClick();
                  onReturnLobby();
                }}
                className={`ob-btn ob-btn-secondary w-full !h-10 text-xs ${
                  onOpenLeaderboard ? '' : 'col-span-2'
                }`}
              >
                <Home className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                <span>Lobby</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
