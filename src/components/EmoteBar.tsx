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
      {/* Expanded Taunts Drawer — safely constrained to viewport width */}
      {isOpen && (
        <div className="mb-2 p-2 rounded-xl bg-[#0D1117]/95 border border-[#3B4758] shadow-2xl backdrop-blur-md grid grid-cols-2 xs:grid-cols-3 gap-1.5 w-[min(320px,calc(100vw-24px))]">
          {EMOTES.map((emote, idx) => {
            const isBroadcasting = activeEmoteId === emote.id;
            const cleanText = emote.label || emote.badgeText.replace(/^[^\w\s]+/, '').trim();

            return (
              <button
                key={emote.id}
                type="button"
                onClick={(e) => handleEmote(emote.id, e)}
                disabled={cooldown}
                className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border text-left transition-colors active:scale-95 cursor-pointer min-w-0 ${
                  isBroadcasting
                    ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#F5A623]'
                    : 'border-[#28313E] bg-[#141921] hover:border-[#3B4758] text-[#F1F3F5]'
                } ${cooldown ? 'opacity-55 cursor-not-allowed' : ''}`}
              >
                <span className="font-display text-xs font-bold uppercase tracking-wide truncate">
                  {cleanText}
                </span>
                <span className="font-num text-[10px] text-[#98A3B3] shrink-0">
                  [{idx + 1}]
                </span>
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
          className={`h-9 px-2.5 rounded-lg border font-display font-bold text-xs uppercase tracking-wide flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
            activeEmoteId === EMOTES[0].id
              ? 'bg-[#F5A623] text-[#0B0F13] border-[#FFCA66]'
              : 'ob-hud-plate text-[#F1F3F5] hover:border-[#F5A623]/60'
          } ${cooldown ? 'opacity-50 cursor-not-allowed' : ''}`}
          title="Quick Broadcast Taunt [1]"
          aria-label="Quick Broadcast Taunt"
        >
          <Radio className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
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
          className={`h-9 px-2.5 rounded-lg border font-display font-bold text-xs uppercase tracking-wide flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
            isOpen
              ? 'bg-[#F5A623] text-[#0B0F13] border-[#FFCA66]'
              : 'ob-hud-plate text-[#98A3B3] hover:text-[#F1F3F5] hover:border-[#3B4758]'
          }`}
          title="Taunts Drawer [1-6]"
          aria-expanded={isOpen}
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
          <span>TAUNTS</span>
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 shrink-0" />
          )}
        </button>
      </div>
    </div>
  );
};
