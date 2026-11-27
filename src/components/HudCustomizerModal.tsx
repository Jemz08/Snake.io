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
  joystick: 'Movement Joystick',
  firePad: 'Aim & Fire Pad',
  boostBtn: 'Boost Trigger',
  abilityBtn: 'Active Ability',
  weaponGauge: 'Ammo Gauge',
  minimap: 'Radar Minimap',
  statsBar: 'Vital Stats Bar',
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
    `absolute cursor-move border-2 flex flex-col items-center justify-center transition-colors ${
      selectedKey === key
        ? 'bg-[#F5A623]/20 border-[#F5A623] text-[#F1F3F5] z-20'
        : 'bg-[#141921]/90 border-[#333F50] text-[#98A3B3] z-10'
    }`;

  return (
    <div
      id="hud-customizer-modal"
      className="fixed inset-0 bg-[#0B0F13]/96 z-50 flex flex-col select-none text-[#F1F3F5]"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#0F1319] border-b border-[#28313E] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#1B222C] border border-[#333F50] flex items-center justify-center text-[#F5A623] shrink-0">
            <Sliders className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-extrabold text-base sm:text-lg uppercase tracking-wide leading-none truncate">
              HUD &amp; Controls Layout
            </h2>
            <p className="text-xs text-[#98A3B3] truncate mt-0.5 hidden sm:block">
              Tap any control to tune scale, opacity, and visibility
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="ob-btn ob-btn-secondary !min-h-[36px] !px-3 text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Reset</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="ob-btn ob-btn-primary !min-h-[36px] !px-3.5 text-xs"
          >
            <Check className="w-4 h-4" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close HUD Editor"
            className="ob-btn-icon !w-9 !h-9 !min-w-[36px] !min-h-[36px]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Stage Preview */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative flex-1 min-h-0 bg-[#090C10] overflow-hidden border border-dashed border-[#333F50] m-2 sm:m-3 rounded-xl"
      >
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #4B5A70 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Stats Bar */}
        <div
          id="hud-edit-stats"
          onPointerDown={(e) => handlePointerDown('statsBar', e)}
          className={`${itemClass('statsBar')} rounded-lg px-3 py-1.5 flex-row gap-1.5`}
          style={{
            left: `${config.statsBar.x}%`,
            top: `${config.statsBar.y}%`,
            transform: 'translate(-50%, 0)',
            opacity: config.statsBar.visible ? config.statsBar.opacity : 0.25,
          }}
        >
          <Move className="w-3.5 h-3.5 text-[#F5A623]" />
          <span className="font-display text-xs font-bold uppercase whitespace-nowrap">Stats Bar</span>
        </div>

        {/* Minimap */}
        <div
          id="hud-edit-minimap"
          onPointerDown={(e) => handlePointerDown('minimap', e)}
          className={`${itemClass('minimap')} rounded-xl`}
          style={{
            left: `${config.minimap.x}%`,
            top: `${config.minimap.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: config.minimap.visible ? config.minimap.opacity : 0.25,
            width: Math.round(92 * config.minimap.scale),
            height: Math.round(92 * config.minimap.scale),
          }}
        >
          <Compass className="w-6 h-6 text-[#F5A623] mb-0.5" />
          <span className="font-num text-[10px] font-bold">RADAR</span>
        </div>

        {/* Weapon Gauge */}
        <div
          id="hud-edit-weapon"
          onPointerDown={(e) => handlePointerDown('weaponGauge', e)}
          className={`${itemClass('weaponGauge')} rounded-xl px-2.5 py-2`}
          style={{
            left: `${config.weaponGauge.x}%`,
            top: `${config.weaponGauge.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: config.weaponGauge.visible ? config.weaponGauge.opacity : 0.25,
          }}
        >
          <Zap className="w-4 h-4 text-[#F5A623] mb-0.5" />
          <span className="font-num text-[10px] font-bold whitespace-nowrap">AMMO</span>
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
          <span className="font-num text-[11px] font-bold">JOY</span>
          {config.isFloatingJoystick && (
            <span className="absolute -top-6 px-1.5 py-0.5 rounded bg-[#141921] border border-[#F5A623]/60 font-num text-[9px] text-[#F5A623] uppercase whitespace-nowrap">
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
          <Crosshair className="w-5 h-5 text-[#F5A623] mb-0.5" />
          <span className="font-num text-[9px] font-bold">AIM</span>
        </div>

        {/* Boost */}
        <div
          id="hud-edit-boost"
          onPointerDown={(e) => handlePointerDown('boostBtn', e)}
          className={`${itemClass('boostBtn')} rounded-xl`}
          style={{
            left: `${config.boostBtn.x}%`,
            top: `${config.boostBtn.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: config.boostBtn.visible ? config.boostBtn.opacity : 0.25,
            width: Math.round(58 * config.boostBtn.scale),
            height: Math.round(58 * config.boostBtn.scale),
          }}
        >
          <Flame className="w-5 h-5 text-[#F5A623]" />
          <span className="font-num text-[9px] font-bold">BOOST</span>
        </div>

        {/* Ability */}
        {config.abilityBtn && (
          <div
            id="hud-edit-ability"
            onPointerDown={(e) => handlePointerDown('abilityBtn', e)}
            className={`${itemClass('abilityBtn')} rounded-xl`}
            style={{
              left: `${config.abilityBtn.x}%`,
              top: `${config.abilityBtn.y}%`,
              transform: 'translate(-50%, -50%)',
              opacity: config.abilityBtn.visible ? config.abilityBtn.opacity : 0.25,
              width: Math.round(58 * config.abilityBtn.scale),
              height: Math.round(58 * config.abilityBtn.scale),
            }}
          >
            <Sparkles className="w-5 h-5 text-[#F5A623]" />
            <span className="font-num text-[9px] font-bold">SKILL</span>
          </div>
        )}
      </div>

      {/* Bottom Inspector Controls — Responsive Wrap */}
      <div className="bg-[#0F1319] border-t border-[#28313E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <span className="font-num text-[10px] text-[#98A3B3] uppercase block leading-none">
              Selected Control
            </span>
            <span className="font-display text-sm font-extrabold uppercase text-[#F5A623]">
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
            className="ob-btn ob-btn-secondary !min-h-[34px] !px-2.5 text-xs"
          >
            {currentItem.visible ? <Eye className="w-3.5 h-3.5 text-[#22C55E]" /> : <EyeOff className="w-3.5 h-3.5 text-[#98A3B3]" />}
            <span>{currentItem.visible ? 'Visible' : 'Hidden'}</span>
          </button>

          {selectedKey === 'joystick' && (
            <button
              type="button"
              onClick={() =>
                setConfig((prev) => ({ ...prev, isFloatingJoystick: !prev.isFloatingJoystick }))
              }
              className="ob-btn ob-btn-secondary !min-h-[34px] !px-2.5 text-xs border-[#F5A623]/45 text-[#F5A623]"
            >
              {config.isFloatingJoystick ? <Waves className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
              <span>{config.isFloatingJoystick ? 'Floating' : 'Fixed'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2">
            <span className="font-num text-[11px] font-bold text-[#98A3B3] uppercase">Scale</span>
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
            <span className="font-num text-xs font-bold text-[#F1F3F5] w-10 text-right">
              {Math.round(currentItem.scale * 100)}%
            </span>
          </label>

          <label className="flex items-center gap-2">
            <span className="font-num text-[11px] font-bold text-[#98A3B3] uppercase">Opacity</span>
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
            <span className="font-num text-xs font-bold text-[#F1F3F5] w-10 text-right">
              {Math.round(currentItem.opacity * 100)}%
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};
