import React, { useState, useRef } from 'react';
import { HudLayoutConfig } from '../types';
import { saveHudLayout, resetHudLayout } from '../utils/hudLayout';
import {
  Sliders,
  RotateCcw,
  Check,
  X,
  Move,
  Flame,
  Crosshair,
  Compass,
  Zap,
  Sparkles,
  Eye,
  EyeOff,
  Pin,
  Waves,
} from 'lucide-react';
import { playRetroButtonClick } from '../utils/audio';

interface HudCustomizerModalProps {
  layout: HudLayoutConfig;
  onSave: (newLayout: HudLayoutConfig) => void;
  onClose: () => void;
}

type SelectedElementKey =
  | 'joystick'
  | 'firePad'
  | 'boostBtn'
  | 'abilityBtn'
  | 'weaponGauge'
  | 'minimap'
  | 'statsBar';

const ELEMENT_LABELS: Record<SelectedElementKey, string> = {
  joystick: 'Movement joystick',
  firePad: 'Aim & fire pad',
  boostBtn: 'Boost trigger',
  abilityBtn: 'Active ability',
  weaponGauge: 'Weapon strip',
  minimap: 'Radar minimap',
  statsBar: 'Vital stats bar',
};

export const HudCustomizerModal: React.FC<HudCustomizerModalProps> = ({
  layout: initialLayout,
  onSave,
  onClose,
}) => {
  const [config, setConfig] = useState<HudLayoutConfig>({ ...initialLayout });
  const [selectedKey, setSelectedKey] = useState<SelectedElementKey>('firePad');
  const [activeDragKey, setActiveDragKey] = useState<SelectedElementKey | null>(null);
  const dragStartRef = useRef<{ clientX: number; clientY: number; initX: number; initY: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const touchDistanceRef = useRef<number | null>(null);
  const initialScaleRef = useRef<number>(1.0);

  const handlePointerDown = (key: SelectedElementKey, e: React.PointerEvent) => {
    e.stopPropagation();
    setSelectedKey(key);
    setActiveDragKey(key);
    const item = config[key];
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      initX: item.x,
      initY: item.y,
    };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activeDragKey || !dragStartRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragStartRef.current.clientX) / rect.width) * 100;
    const dy = ((e.clientY - dragStartRef.current.clientY) / rect.height) * 100;

    const newX = Math.max(6, Math.min(94, dragStartRef.current.initX + dx));
    const newY = Math.max(8, Math.min(92, dragStartRef.current.initY + dy));

    setConfig((prev) => ({
      ...prev,
      [activeDragKey]: {
        ...prev[activeDragKey],
        x: Math.round(newX),
        y: Math.round(newY),
      },
    }));
  };

  const handlePointerUp = () => {
    if (activeDragKey) {
      setActiveDragKey(null);
      dragStartRef.current = null;
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && selectedKey) {
      touchDistanceRef.current = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialScaleRef.current = config[selectedKey].scale;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && touchDistanceRef.current !== null && selectedKey) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = dist / touchDistanceRef.current;
      const newScale = Math.max(0.6, Math.min(1.5, initialScaleRef.current * ratio));
      setConfig((prev) => ({
        ...prev,
        [selectedKey]: {
          ...prev[selectedKey],
          scale: parseFloat(newScale.toFixed(2)),
        },
      }));
    }
  };

  const handleTouchEnd = () => {
    touchDistanceRef.current = null;
  };

  const handleSave = () => {
    playRetroButtonClick();
    saveHudLayout(config);
    onSave(config);
    onClose();
  };

  const handleReset = () => {
    playRetroButtonClick();
    setConfig(resetHudLayout());
  };

  const currentItem = config[selectedKey];

  const itemClass = (key: SelectedElementKey) =>
    `absolute cursor-move border flex flex-col items-center justify-center transition-colors ${
      selectedKey === key
        ? 'bg-[#19202B] border-[#E8A32A] text-[#EEF2F7] z-20'
        : 'bg-[#11161E]/90 border-[rgba(232,238,246,0.16)] text-[#99A4B3] z-10'
    }`;

  return (
    <div
      id="hud-customizer-modal"
      className="fixed inset-0 bg-[#0A0D12]/96 z-50 flex flex-col select-none text-[#EEF2F7]"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Header — 56px consistent dialog bar with 2px gold notch */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 min-h-14 py-2 bg-[#0E1219] border-b border-[rgba(232,238,246,0.08)] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-0.5 h-5 rounded-full bg-[#E8A32A] shrink-0" aria-hidden="true" />
          <div className="w-7 h-7 rounded-md bg-[#19202B] border border-[rgba(232,238,246,0.08)] flex items-center justify-center text-[#99A4B3] shrink-0">
            <Sliders className="w-4 h-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#EEF2F7] leading-tight truncate">
              HUD layout
            </h2>
            <p className="text-xs text-[#6B7687] truncate hidden sm:block">
              Drag controls to reposition, or pinch to scale
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="ob-btn ob-btn-secondary !h-9 !px-3 text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
            <span className="hidden xs:inline">Reset</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="ob-btn ob-btn-primary chamfer-sm !h-9 !px-3.5 text-xs"
          >
            <Check className="w-4 h-4" strokeWidth={2} />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close HUD editor"
            className="ob-btn-icon"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Interactive Stage Preview — Clean architectural arena surface */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative flex-1 min-h-0 bg-[#0A0D12] overflow-hidden border border-[rgba(232,238,246,0.1)] m-3 rounded-lg"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(232,238,246,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(232,238,246,0.03) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      >
        {/* Stats Bar */}
        <div
          id="hud-edit-stats"
          onPointerDown={(e) => handlePointerDown('statsBar', e)}
          className={`${itemClass('statsBar')} rounded-md px-3 py-1.5 flex-row gap-1.5`}
          style={{
            left: `${config.statsBar.x}%`,
            top: `${config.statsBar.y}%`,
            transform: 'translate(-50%, 0)',
            opacity: config.statsBar.visible ? config.statsBar.opacity : 0.25,
          }}
        >
          <Move className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
          <span className="text-xs font-medium whitespace-nowrap">Stats bar</span>
        </div>

        {/* Minimap */}
        <div
          id="hud-edit-minimap"
          onPointerDown={(e) => handlePointerDown('minimap', e)}
          className={`${itemClass('minimap')} rounded-lg`}
          style={{
            left: `${config.minimap.x}%`,
            top: `${config.minimap.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: config.minimap.visible ? config.minimap.opacity : 0.25,
            width: Math.round(92 * config.minimap.scale),
            height: Math.round(92 * config.minimap.scale),
          }}
        >
          <Compass className="w-5 h-5 text-[#99A4B3] mb-0.5" strokeWidth={1.75} />
          <span className="text-[11px] font-medium">Radar</span>
        </div>

        {/* Weapon Gauge */}
        <div
          id="hud-edit-weapon"
          onPointerDown={(e) => handlePointerDown('weaponGauge', e)}
          className={`${itemClass('weaponGauge')} rounded-lg px-2.5 py-2`}
          style={{
            left: `${config.weaponGauge.x}%`,
            top: `${config.weaponGauge.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: config.weaponGauge.visible ? config.weaponGauge.opacity : 0.25,
          }}
        >
          <Zap className="w-4 h-4 text-[#99A4B3] mb-0.5" strokeWidth={1.75} />
          <span className="text-[11px] font-medium whitespace-nowrap">Weapon</span>
        </div>

        {/* Joystick */}
        <div
          id="hud-edit-joystick"
          onPointerDown={(e) => handlePointerDown('joystick', e)}
          className={`${itemClass('joystick')} rounded-full`}
          style={{
            left: `${config.joystick.x}%`,
            top: `${config.joystick.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: config.joystick.visible ? config.joystick.opacity : 0.25,
            width: Math.round(96 * config.joystick.scale),
            height: Math.round(96 * config.joystick.scale),
          }}
        >
          <span className="text-xs font-medium">Stick</span>
          {config.isFloatingJoystick && (
            <span className="absolute -top-6 px-1.5 py-0.5 rounded bg-[#11161E] border border-[#E8A32A]/50 text-[10px] font-medium text-[#E8A32A] whitespace-nowrap">
              Floating
            </span>
          )}
        </div>

        {/* Fire Pad */}
        <div
          id="hud-edit-firepad"
          onPointerDown={(e) => handlePointerDown('firePad', e)}
          className={`${itemClass('firePad')} rounded-full`}
          style={{
            left: `${config.firePad.x}%`,
            top: `${config.firePad.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: config.firePad.visible ? config.firePad.opacity : 0.25,
            width: Math.round(92 * config.firePad.scale),
            height: Math.round(92 * config.firePad.scale),
          }}
        >
          <Crosshair className="w-5 h-5 text-[#99A4B3] mb-0.5" strokeWidth={1.75} />
          <span className="text-[11px] font-medium">Aim</span>
        </div>

        {/* Boost */}
        <div
          id="hud-edit-boost"
          onPointerDown={(e) => handlePointerDown('boostBtn', e)}
          className={`${itemClass('boostBtn')} rounded-lg`}
          style={{
            left: `${config.boostBtn.x}%`,
            top: `${config.boostBtn.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: config.boostBtn.visible ? config.boostBtn.opacity : 0.25,
            width: Math.round(58 * config.boostBtn.scale),
            height: Math.round(58 * config.boostBtn.scale),
          }}
        >
          <Flame className="w-4 h-4 text-[#99A4B3]" strokeWidth={1.75} />
          <span className="text-[10px] font-medium mt-0.5">Boost</span>
        </div>

        {/* Ability */}
        {config.abilityBtn && (
          <div
            id="hud-edit-ability"
            onPointerDown={(e) => handlePointerDown('abilityBtn', e)}
            className={`${itemClass('abilityBtn')} rounded-lg`}
            style={{
              left: `${config.abilityBtn.x}%`,
              top: `${config.abilityBtn.y}%`,
              transform: 'translate(-50%, -50%)',
              opacity: config.abilityBtn.visible ? config.abilityBtn.opacity : 0.25,
              width: Math.round(58 * config.abilityBtn.scale),
              height: Math.round(58 * config.abilityBtn.scale),
            }}
          >
            <Sparkles className="w-4 h-4 text-[#99A4B3]" strokeWidth={1.75} />
            <span className="text-[10px] font-medium mt-0.5">Skill</span>
          </div>
        )}
      </div>

      {/* Bottom Inspector Controls */}
      <div className="bg-[#0E1219] border-t border-[rgba(232,238,246,0.08)] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <span className="text-[11px] text-[#6B7687] block leading-none">
              Selected control
            </span>
            <span className="text-sm font-medium text-[#E8A32A]">
              {ELEMENT_LABELS[selectedKey]}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              setConfig((prev) => ({
                ...prev,
                [selectedKey]: { ...prev[selectedKey], visible: !prev[selectedKey].visible },
              }))
            }
            className="ob-btn ob-btn-secondary !h-8 !px-2.5 text-xs"
          >
            {currentItem.visible ? (
              <Eye className="w-3.5 h-3.5 text-[#38B778]" strokeWidth={1.75} />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-[#6B7687]" strokeWidth={1.75} />
            )}
            <span>{currentItem.visible ? 'Visible' : 'Hidden'}</span>
          </button>

          {selectedKey === 'joystick' && (
            <button
              type="button"
              onClick={() =>
                setConfig((prev) => ({ ...prev, isFloatingJoystick: !prev.isFloatingJoystick }))
              }
              className="ob-btn ob-btn-secondary !h-8 !px-2.5 text-xs"
            >
              {config.isFloatingJoystick ? (
                <Waves className="w-3.5 h-3.5 text-[#E8A32A]" strokeWidth={1.75} />
              ) : (
                <Pin className="w-3.5 h-3.5 text-[#99A4B3]" strokeWidth={1.75} />
              )}
              <span>{config.isFloatingJoystick ? 'Floating' : 'Fixed'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2">
            <span className="text-xs text-[#99A4B3]">Scale</span>
            <input
              type="range"
              min="0.6"
              max="1.5"
              step="0.05"
              value={currentItem.scale}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setConfig((prev) => ({
                  ...prev,
                  [selectedKey]: { ...prev[selectedKey], scale: val },
                }));
              }}
              className="w-28 sm:w-36 ob-range"
            />
            <span className="font-num text-xs font-medium text-[#EEF2F7] w-10 text-right">
              {Math.round(currentItem.scale * 100)}%
            </span>
          </label>

          <label className="flex items-center gap-2">
            <span className="text-xs text-[#99A4B3]">Opacity</span>
            <input
              type="range"
              min="0.35"
              max="1.0"
              step="0.05"
              value={currentItem.opacity}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setConfig((prev) => ({
                  ...prev,
                  [selectedKey]: { ...prev[selectedKey], opacity: val },
                }));
              }}
              className="w-24 sm:w-32 ob-range"
            />
            <span className="font-num text-xs font-medium text-[#EEF2F7] w-10 text-right">
              {Math.round(currentItem.opacity * 100)}%
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};
