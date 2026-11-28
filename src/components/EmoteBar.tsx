import React, { useState, useEffect, useCallback } from 'react';
import { EmoteType } from '../types';
import { EMOTES } from '../utils/emotes';
import { MessageSquare, ChevronUp, ChevronDown, Radio } from 'lucide-react';
import { playRetroButtonClick } from '../utils/audio';

interface EmoteBarProps {
  onTriggerEmote: (emoteId: EmoteType) => void;
  disabled?: boolean;
}

export const EmoteBar: React.FC<EmoteBarProps> = ({ onTriggerEmote, disabled }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [activeEmoteId, setActiveEmoteId] = useState<EmoteType | null>(null);

  const handleEmote = useCallback(
    (emoteId: EmoteType, e?: React.MouseEvent | React.TouchEvent | React.PointerEvent) => {
      if (e) e.stopPropagation();
      if (disabled || cooldown) return;

      playRetroButtonClick();
      setActiveEmoteId(emoteId);
      onTriggerEmote(emoteId);
      setCooldown(true);
      setIsOpen(false);

      setTimeout(() => setActiveEmoteId(null), 700);
      setTimeout(() => setCooldown(false), 1200);
    },
    [disabled, cooldown, onTriggerEmote]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        ['1', '2', '3', '4', '5', '6'].includes(e.key) &&
        !disabled &&
        !cooldown &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        const index = parseInt(e.key, 10) - 1;
        if (EMOTES[index]) {
          handleEmote(EMOTES[index].id);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, cooldown, handleEmote]);

  return (
    <div
      id="hud-emote-bar"
      className="pointer-events-auto select-none flex flex-col items-start z-40 touch-manipulation"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Expanded Callouts Drawer */}
      {isOpen && (
        <div className="mb-2 p-2 rounded-lg bg-[#11161E]/95 border border-[rgba(232,238,246,0.14)] backdrop-blur-md grid grid-cols-2 xs:grid-cols-3 gap-1.5 w-[min(320px,calc(100vw-24px))] ui-modal-dialog">
          {EMOTES.map((emote, idx) => {
            const isBroadcasting = activeEmoteId === emote.id;
            const cleanText = emote.label || emote.badgeText;

            return (
              <button
                key={emote.id}
                type="button"
                onClick={(e) => handleEmote(emote.id, e)}
                disabled={cooldown}
                className={`flex items-center justify-between gap-2 px-2.5 h-9 rounded-md border text-left transition-colors active:scale-95 cursor-pointer min-w-0 ${
                  isBroadcasting
                    ? 'border-[rgba(232,163,42,0.5)] bg-[rgba(232,163,42,0.14)] text-[#E8A32A]'
                    : 'border-[rgba(232,238,246,0.08)] bg-[#0A0D12]/80 hover:border-[rgba(232,238,246,0.2)] text-[#EEF2F7]'
                } ${cooldown ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span className="text-xs font-medium truncate">{cleanText}</span>
                <span className="ui-keycap shrink-0">{idx + 1}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Control Row */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          id="btn-quick-taunt"
          onClick={(e) => handleEmote(EMOTES[0].id, e)}
          disabled={cooldown}
          className={`h-9 px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
            activeEmoteId === EMOTES[0].id
              ? 'bg-[#E8A32A] text-[#0A0D12] border-[rgba(255,224,150,0.6)]'
              : 'ob-hud-plate text-[#EEF2F7] hover:border-[rgba(232,238,246,0.22)]'
          } ${cooldown ? 'opacity-50 cursor-not-allowed' : ''}`}
          title="Quick broadcast [1]"
          aria-label="Quick broadcast"
        >
          <Radio className="w-3.5 h-3.5 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
          <span className="hidden xs:inline">{EMOTES[0].label}</span>
        </button>

        <button
          type="button"
          id="btn-toggle-taunts"
          onClick={(e) => {
            e.stopPropagation();
            playRetroButtonClick();
            setIsOpen((prev) => !prev);
          }}
          className={`h-9 px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
            isOpen
              ? 'bg-[#19202B] text-[#EEF2F7] border-[rgba(232,163,42,0.5)]'
              : 'ob-hud-plate text-[#99A4B3] hover:text-[#EEF2F7] hover:border-[rgba(232,238,246,0.18)]'
          }`}
          title="Callouts drawer [1–6]"
          aria-expanded={isOpen}
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>Taunts</span>
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          )}
        </button>
      </div>
    </div>
  );
};
