import React, { useState } from 'react';
import { EMOTES } from '../utils/emotes';
import { EmoteType, PlayerProfile } from '../types';
import { MessageSquare, Volume2, Check, Radio } from 'lucide-react';
import {
  playRetroButtonClick,
  playAbilitySound,
  playCashSound,
  playShieldDeflectSound,
} from '../utils/audio';
import { ModalShell } from './ui/OrdnancePrimitives';

interface TauntsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile?: PlayerProfile;
  onUpdateProfile?: (profile: Partial<PlayerProfile>) => void;
  onSelectEmote?: (emoteId: EmoteType) => void;
}

export const TauntsModal: React.FC<TauntsModalProps> = ({
  isOpen,
  onClose,
  profile,
  onUpdateProfile,
  onSelectEmote,
}) => {
  const [testedEmote, setTestedEmote] = useState<EmoteType | null>(null);
  const currentEquippedId = profile?.selectedEmoteId || 'target';

  if (!isOpen) return null;

  const playTauntAudio = (emoteId: EmoteType) => {
    if (emoteId === 'target') playAbilitySound('robot');
    else if (emoteId === 'gg') playCashSound();
    else if (emoteId === 'overload') playAbilitySound('storm');
    else if (emoteId === 'fire') playAbilitySound('devil');
    else if (emoteId === 'shield') playShieldDeflectSound();
    else if (emoteId === 'dust') playAbilitySound('phoenix');
    else playRetroButtonClick();
  };

  const handleTestTaunt = (emoteId: EmoteType, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setTestedEmote(emoteId);
    playTauntAudio(emoteId);
    setTimeout(() => {
      setTestedEmote((prev) => (prev === emoteId ? null : prev));
    }, 2200);
  };

  const handleEquipTaunt = (emoteId: EmoteType, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    playRetroButtonClick();
    playTauntAudio(emoteId);
    setTestedEmote(emoteId);
    onUpdateProfile?.({ selectedEmoteId: emoteId });
    onSelectEmote?.(emoteId);
  };

  const activePreview = testedEmote ? EMOTES.find((e) => e.id === testedEmote) : null;

  return (
    <ModalShell
      id="taunts-modal"
      title="Combat taunts"
      badge={`${EMOTES.length} ready`}
      icon={<MessageSquare className="w-4 h-4" strokeWidth={1.75} />}
      maxWidthClass="max-w-xl"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#6B7687] truncate">
            Press keys 1–6 during a match to trigger live.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ob-btn ob-btn-primary chamfer-sm !h-9 !px-4 text-xs shrink-0"
          >
            Done
          </button>
        </div>
      }
    >
      {/* Broadcast Preview Strip */}
      <div className="px-4 py-3 bg-[#0A0D12] border-b border-[rgba(232,238,246,0.08)] flex items-center justify-center min-h-[52px] shrink-0">
        {activePreview ? (
          <div className="px-3.5 py-1.5 rounded-md bg-[#19202B] border border-[#E8A32A]/60 flex items-center gap-2.5">
            <Radio className="w-3.5 h-3.5 text-[#E8A32A] shrink-0" strokeWidth={1.75} />
            <span className="text-sm font-medium text-[#EEF2F7]">
              {activePreview.label}
            </span>
            <span className="text-[11px] font-medium text-[#E8A32A]">
              Live
            </span>
          </div>
        ) : (
          <span className="text-xs text-[#6B7687]">
            Select any taunt below to preview its callout
          </span>
        )}
      </div>

      {/* Taunts Grid */}
      <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 ob-scroll scrollbar-thin flex-1">
        {EMOTES.map((emote, idx) => {
          const isEquipped = currentEquippedId === emote.id;
          const isTesting = testedEmote === emote.id;
          const cleanLabel = emote.label || emote.badgeText.replace(/^[^\w\s]+/, '').trim();

          return (
            <div
              key={emote.id}
              onClick={(e) => handleTestTaunt(emote.id, e)}
              className={`relative p-3.5 rounded-lg border flex flex-col justify-between gap-3 cursor-pointer transition-colors overflow-hidden ${
                isEquipped
                  ? 'border-[#E8A32A]/70 bg-[#19202B]'
                  : isTesting
                  ? 'border-[rgba(232,238,246,0.18)] bg-[#19202B]/80'
                  : 'border-[rgba(232,238,246,0.08)] bg-[#11161E] hover:border-[rgba(232,238,246,0.16)]'
              }`}
            >
              {isEquipped && (
                <span className="absolute inset-y-0 left-0 w-0.5 bg-[#E8A32A]" aria-hidden="true" />
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#EEF2F7] truncate">
                  {cleanLabel}
                </span>
                <span className="ui-keycap shrink-0">{idx + 1}</span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[rgba(232,238,246,0.08)]">
                <button
                  type="button"
                  onClick={(e) => handleTestTaunt(emote.id, e)}
                  className="ob-btn ob-btn-ghost !h-8 !px-2.5 text-xs"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
                  <span>Preview</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleEquipTaunt(emote.id, e)}
                  className={`ob-btn !h-8 !px-3 text-xs ${
                    isEquipped ? 'ob-btn-primary' : 'ob-btn-secondary'
                  }`}
                >
                  {isEquipped ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span>Primary</span>
                    </>
                  ) : (
                    <span>Equip</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
};
