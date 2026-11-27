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
      title="Combat Taunts"
      subtitle="Broadcast callouts in-arena via the Taunts bar or keys 1–6"
      badge={`${EMOTES.length} READY`}
      icon={<MessageSquare className="w-5 h-5" />}
      maxWidthClass="max-w-xl"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#98A3B3] truncate">Hotkeys 1–6 trigger callouts live.</span>
          <button
            type="button"
            onClick={onClose}
            className="ob-btn ob-btn-primary !min-h-[36px] !px-4 text-xs shrink-0"
          >
            Confirm
          </button>
        </div>
      }
    >
      {/* Broadcast Preview Bar */}
      <div className="px-4 py-3 bg-[#090C10] border-b border-[#28313E] flex items-center justify-center min-h-[56px] shrink-0">
        {activePreview ? (
          <div className="px-3.5 py-1.5 rounded-lg bg-[#141921] border border-[#F5A623] flex items-center gap-2.5">
            <Radio className="w-4 h-4 text-[#F5A623] shrink-0" />
            <span className="font-display text-sm font-extrabold uppercase tracking-wider text-[#F1F3F5]">
              {activePreview.label}
            </span>
            <span className="font-num text-[10px] font-bold text-[#F5A623] uppercase">
              TRANSMITTING
            </span>
          </div>
        ) : (
          <span className="text-xs text-[#98A3B3]">
            Select any taunt card below to preview its radio cue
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
              className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 cursor-pointer transition-colors ${
                isEquipped
                  ? 'border-[#F5A623] bg-[#1D1810]'
                  : isTesting
                  ? 'border-[#3B4758] bg-[#1B222C]'
                  : 'border-[#28313E] bg-[#141921] hover:border-[#3B4758]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-extrabold uppercase tracking-wide text-[#F1F3F5] truncate">
                  {cleanLabel}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#0B0F13] border border-[#28313E] font-num text-[10px] font-bold text-[#98A3B3] shrink-0">
                  KEY {idx + 1}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222A36]">
                <button
                  type="button"
                  onClick={(e) => handleTestTaunt(emote.id, e)}
                  className="ob-btn ob-btn-ghost !min-h-[32px] !px-2.5 text-[11px]"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
                  <span>Preview</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleEquipTaunt(emote.id, e)}
                  className={`ob-btn !min-h-[32px] !px-3 text-[11px] ${
                    isEquipped ? 'ob-btn-primary' : 'ob-btn-secondary'
                  }`}
                >
                  {isEquipped ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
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
