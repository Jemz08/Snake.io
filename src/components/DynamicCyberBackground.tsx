import React from 'react';
import { SnakeArchetype } from '../types';
import { GAME_ART } from '../utils/uiAssets';

interface DynamicCyberBackgroundProps {
  archetype?: SnakeArchetype;
  className?: string;
}

/**
 * Arena Hangar Backdrop — blends the matte steel environment artwork cleanly into
 * #0A0D12 so the live 3D armored serpent commands the stage without visual noise.
 */
export const DynamicCyberBackground: React.FC<DynamicCyberBackgroundProps> = ({
  className = '',
}) => {
  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none select-none overflow-hidden bg-[#0A0D12] ${className}`}
      style={{ zIndex: 0 }}
    >
      <img
        src={GAME_ART.hangarBackdrop}
        alt=""
        draggable={false}
        className="w-full h-full object-cover object-center opacity-40 sm:opacity-50"
      />

      {/* Quiet perimeter scrim leaving the center stage clean and deep */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 72% 62% at 54% 46%, rgba(10, 13, 18, 0.32) 0%, rgba(10, 13, 18, 0.84) 72%, #0A0D12 100%)',
        }}
      />

      {/* Top and bottom calm bands for perimeter navigation legibility */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(10, 13, 18, 0.88) 0%, rgba(10, 13, 18, 0.08) 18%, rgba(10, 13, 18, 0.08) 76%, rgba(10, 13, 18, 0.94) 100%)',
        }}
      />
    </div>
  );
};
