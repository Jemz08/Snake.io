import { DeathEffectType, ExplosionEffect, Particle } from '../types';
import { playDeathEffectSound } from '../utils/audio';

/**
 * Emits bespoke explosion rings and particle bursts for all 10 collectible
 * elimination effects (and legacy aliases).
 */
export function emitDeathEffect(
  type: DeathEffectType,
  x: number,
  y: number,
  explosions: ExplosionEffect[],
  particles: Particle[],
  nextId: () => number
): void {
  playDeathEffectSound(type);

  if (type === 'retro-pixel-kaboom' || type === 'nuclear-supernova' || type === 'cyber-matrix') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 20,
      maxRadius: 115,
      color: '#f97316',
      alpha: 1,
      duration: 550,
      elapsed: 0,
      style: 'retro-pixel-puff',
    });
    for (let i = 0; i < 42; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      const isSmoke = Math.random() < 0.25;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: isSmoke ? '#64748b' : Math.random() > 0.4 ? '#f97316' : '#facc15',
        size: Math.random() * 6 + 4,
        life: Math.floor(Math.random() * 20 + 25),
        maxLife: 45,
        shape: 'retro-flame-pixel',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.1,
      });
    }
  } else if (type === 'retro-crt-glitch') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 25,
      maxRadius: 125,
      color: '#22c55e',
      alpha: 1,
      duration: 580,
      elapsed: 0,
      style: 'retro-crt-glitch',
    });
    const glitchWords = ['0x00', 'ERR', 'FATAL', 'NULL', '404', 'FAIL'];
    for (let i = 0; i < 44; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 7 + 2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.5,
        color: Math.random() > 0.5 ? '#22c55e' : Math.random() > 0.5 ? '#ec4899' : '#06b6d4',
        size: Math.random() * 6 + 3,
        life: 38,
        maxLife: 38,
        shape: i % 2 === 0 ? 'retro-glitch-bar' : 'binary',
        text: glitchWords[i % glitchWords.length],
      });
    }
  } else if (type === 'retro-comic-boom' || type === 'laser-fireworks') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 20,
      maxRadius: 120,
      color: '#f43f5e',
      alpha: 1,
      duration: 600,
      elapsed: 0,
      style: 'retro-comic-pow',
    });
    const comicWords = ['POW', 'BOOM', 'KO', 'BAM', 'SNAP'];
    for (let i = 0; i < 44; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 9 + 2;
      const isBadge = i < 5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: isBadge ? '#fbbf24' : Math.random() > 0.5 ? '#f43f5e' : '#fbbf24',
        size: isBadge ? 14 : Math.random() * 6 + 3,
        life: 45,
        maxLife: 45,
        shape: isBadge ? 'retro-comic' : 'star',
        text: isBadge ? comicWords[i % comicWords.length] : undefined,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.15,
      });
    }
  } else if (type === 'retro-arcade-ghost' || type === 'bat-swarm') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 20,
      maxRadius: 105,
      color: '#38bdf8',
      alpha: 1,
      duration: 650,
      elapsed: 0,
      style: 'retro-arcade-ghost',
    });
    for (let g = 0; g < 3; g++) {
      particles.push({
        x: x + (g - 1) * 22,
        y,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -Math.random() * 2.5 - 2,
        color: '#38bdf8',
        secondaryColor: '#ffffff',
        size: 14,
        life: 55,
        maxLife: 55,
        shape: 'retro-ghost',
      });
    }
    for (let i = 0; i < 32; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 1.5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        color: Math.random() > 0.4 ? '#38bdf8' : '#c084fc',
        size: Math.random() * 5 + 3,
        life: 40,
        maxLife: 40,
        shape: 'star',
      });
    }
  } else if (type === 'retro-coin-jackpot' || type === 'golden-cash-storm') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 22,
      maxRadius: 110,
      color: '#fbbf24',
      alpha: 1,
      duration: 550,
      elapsed: 0,
      style: 'retro-coin-shower',
    });
    for (let i = 0; i < 46; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        color: Math.random() > 0.4 ? '#fbbf24' : '#f59e0b',
        size: Math.random() * 6 + 5,
        life: Math.floor(Math.random() * 25 + 25),
        maxLife: 50,
        shape: i % 4 === 0 ? 'dollar' : 'retro-coin',
        text: '777',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.25,
      });
    }
  } else if (type === 'retro-pixel-skull' || type === 'neon-skull') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 25,
      maxRadius: 125,
      color: '#ef4444',
      alpha: 1,
      duration: 620,
      elapsed: 0,
      style: 'retro-pixel-skull',
    });
    particles.push({
      x,
      y,
      vx: 0,
      vy: -0.8,
      color: '#ef4444',
      secondaryColor: '#ffffff',
      size: 24,
      life: 50,
      maxLife: 50,
      shape: 'retro-skull',
    });
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: Math.random() > 0.5 ? '#ef4444' : Math.random() > 0.5 ? '#f97316' : '#f8fafc',
        size: Math.random() * 6 + 3,
        life: 40,
        maxLife: 40,
        shape: 'square',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.2,
      });
    }
  } else if (type === 'retro-synth-vector' || type === 'plasma-storm') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 20,
      maxRadius: 120,
      color: '#06b6d4',
      alpha: 1,
      duration: 520,
      elapsed: 0,
      style: 'retro-synth-vector',
    });
    for (let i = 0; i < 42; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 9 + 3;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: Math.random() > 0.5 ? '#06b6d4' : '#f43f5e',
        size: Math.random() * 7 + 4,
        life: 30,
        maxLife: 30,
        shape: 'retro-vector',
        rotation: angle,
        vRot: (Math.random() - 0.5) * 0.3,
      });
    }
  } else if (type === 'retro-voxel-shatter') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 20,
      maxRadius: 100,
      color: '#3b82f6',
      alpha: 1,
      duration: 600,
      elapsed: 0,
      style: 'retro-voxel-shatter',
    });
    const voxelColors = ['#3b82f6', '#60a5fa', '#1d4ed8', '#93c5fd', '#2563eb'];
    for (let i = 0; i < 44; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 7 + 2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        color: voxelColors[i % voxelColors.length],
        size: Math.random() * 6 + 6,
        life: Math.floor(Math.random() * 20 + 35),
        maxLife: 55,
        shape: 'retro-voxel',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.2,
      });
    }
  } else if (type === 'retro-slime-splat') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 25,
      maxRadius: 110,
      color: '#84cc16',
      alpha: 1,
      duration: 580,
      elapsed: 0,
      style: 'retro-slime-splat',
    });
    for (let i = 0; i < 42; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6.5 + 1.5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: Math.random() > 0.4 ? '#84cc16' : '#10b981',
        size: Math.random() * 8 + 4,
        life: Math.floor(Math.random() * 20 + 25),
        maxLife: 45,
        shape: 'retro-slime',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.1,
      });
    }
  } else if (type === 'retro-black-hole' || type === 'void-singularity') {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 15,
      maxRadius: 125,
      color: '#8b5cf6',
      alpha: 1,
      duration: 720,
      elapsed: 0,
      style: 'retro-black-hole',
    });
    for (let i = 0; i < 46; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: Math.random() > 0.5 ? '#8b5cf6' : '#c084fc',
        size: Math.random() * 5 + 3,
        life: 42,
        maxLife: 42,
        shape: 'circle',
      });
    }
  } else {
    explosions.push({
      id: nextId(),
      x,
      y,
      radius: 20,
      maxRadius: 100,
      color: '#f97316',
      alpha: 1,
      duration: 500,
      elapsed: 0,
      style: 'retro-pixel-puff',
    });
    for (let i = 0; i < 32; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 7 + 2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: '#f97316',
        size: 5,
        life: 30,
        maxLife: 30,
        shape: 'retro-flame-pixel',
      });
    }
  }
}
