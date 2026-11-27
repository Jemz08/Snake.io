import React from 'react';
import { SnakeArchetype } from '../types';
import { GAME_ART } from '../utils/uiAssets';

interface DynamicCyberBackgroundProps {
  archetype?: SnakeArchetype;
  className?: string;
}

/**
 * Ordnance Bay Lobby Backdrop — replaces generic particle constellation canvas
 * with the custom matte-gunmetal hangar bay artwork and seamless #0B0F13 vignette
 * so UI chrome stays effortlessly legible at every aspect ratio.
 */
export const DynamicCyberBackground: React.FC<DynamicCyberBackgroundProps> = ({
  className = '',
}) => {
  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none select-none overflow-hidden bg-[#0B0F13] ${className}`}
      style={{ zIndex: 0 }}
    >
      {/* Hangar Key Art anchored to the right so the calm left/top remains quiet under controls */}
      <img
        src={GAME_ART.hangarBackdrop}
        alt=""
        draggable={false}
        className="w-full h-full object-cover object-right opacity-55 sm:opacity-70"
      />

      {/* Directional matte blend into #0B0F13 so there is zero hard seam or visual clutter */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, #0B0F13 0%, rgba(11, 15, 19, 0.90) 42%, rgba(11, 15, 19, 0.45) 78%, rgba(11, 15, 19, 0.65) 100%)',
        }}
      />

      {/* Top & bottom subtle framing vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(11, 15, 19, 0.80) 0%, rgba(11, 15, 19, 0.12) 22%, rgba(11, 15, 19, 0.15) 78%, rgba(11, 15, 19, 0.88) 100%)',
        }}
      />
    </div>
  );
};
