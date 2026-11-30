import React, { useRef, useEffect, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { GameRenderer } from '../game/GameRenderer';
import { GameHud } from './GameHud';
import {
  BossRaidInfo,
  BountyInfo,
  CombatFeedbackBanner,
  KillNotification,
  ShieldPowerup,
  Snake,
} from '../types';
import { recordRenderFrame } from '../utils/fpsDetector';
import { getSettings } from '../utils/settings';

interface GameCanvasProps {
  engine: GameEngine;
  onExitToLobby: () => void;
  onOpenLeaderboard?: () => void;
  onOpenMissions?: () => void;
  selectedAvatarId?: string;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  engine,
  onExitToLobby,
  onOpenLeaderboard,
  onOpenMissions,
  selectedAvatarId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Smooth Critically-Damped Camera State (persisted outside React renders)
  const cameraRef = useRef({
    x: engine.playerSnake?.x ?? engine.worldSize / 2,
    y: engine.playerSnake?.y ?? engine.worldSize / 2,
    zoom: 1.0,
    initialized: false,
  });

  // Throttled HUD States (~11Hz sync for zero GC thrashing at 120–144Hz)
  const [playerSnake, setPlayerSnake] = React.useState<Snake | null>(engine.playerSnake);
  const [allSnakes, setAllSnakes] = React.useState<Snake[]>(engine.snakes);
  const [shields, setShields] = React.useState<ShieldPowerup[]>(engine.shields);
  const [leaderboard, setLeaderboard] = React.useState(engine.getLeaderboard());
  const [killFeed, setKillFeed] = React.useState<KillNotification[]>([]);
  const [feedbackBanners, setFeedbackBanners] = React.useState<CombatFeedbackBanner[]>([]);
  const [currentWave, setCurrentWave] = React.useState(engine.currentWave);
  const [waveAnnouncement, setWaveAnnouncement] = React.useState<string | null>(engine.waveAnnouncement);
  const [pelletRushTimer, setPelletRushTimer] = React.useState(engine.pelletRushTimer);
  const [waveEnemiesRemaining, setWaveEnemiesRemaining] = React.useState(engine.waveEnemiesRemaining);
  const [bossRaidInfo, setBossRaidInfo] = React.useState<BossRaidInfo | null>(engine.getBossRaidInfo());
  const [bountyInfo, setBountyInfo] = React.useState<BountyInfo | null>(engine.getBountyInfo());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();
    let lastHudUpdate = 0;
    const renderer = new GameRenderer(ctx);
    const reducedMotionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    cameraRef.current.initialized = false;

    const handleResize = () => {
      if (!containerRef.current || !canvas) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      const settings = getSettings();
      const maxDpr = settings.highPerformanceMode ? 1.25 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    const resizeObserver = new ResizeObserver(() => handleResize());
    if (containerRef.current) resizeObserver.observe(containerRef.current);

    const loop = (currentTime: number) => {
      recordRenderFrame(currentTime);

      const dt = lastTime > 0 ? (currentTime - lastTime) / 1000 : 1 / 60;
      lastTime = currentTime;
      const safeDt = Math.min(Math.max(dt, 0.001), 0.04);

      // 1. Update Simulation
      engine.update(safeDt);

      // 2. Render Frame with Critically Damped Camera + Subtle Dynamic Zoom
      const settings = getSettings();
      const maxDpr = settings.highPerformanceMode ? 1.25 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      const player = engine.playerSnake;

      const targetX = player && !player.isDead ? player.x : engine.worldSize / 2;
      const targetY = player && !player.isDead ? player.y : engine.worldSize / 2;
      const isPortrait = width < height;
      const baseZoom = isPortrait ? 0.84 : 1.0;

      // Subtle dynamic pull-out zoom as snake grows or boosts (keeps arena sightlines clear!)
      const lengthZoomDelta = player ? Math.min(0.16, Math.max(0, (player.length - 14) * 0.0022)) : 0;
      const boostZoomDelta = player?.isBoosting ? 0.045 : 0;
      const targetZoom = Math.max(0.66, baseZoom - lengthZoomDelta - boostZoomDelta);

      const cam = cameraRef.current;
      if (!cam.initialized) {
        cam.x = targetX;
        cam.y = targetY;
        cam.zoom = targetZoom;
        cam.initialized = true;
      } else {
        const posLerp = 1 - Math.exp(-11 * safeDt);
        const zoomLerp = 1 - Math.exp(-4.5 * safeDt);
        cam.x += (targetX - cam.x) * posLerp;
        cam.y += (targetY - cam.y) * posLerp;
        cam.zoom += (targetZoom - cam.zoom) * zoomLerp;
      }

      // Optional micro-shake (disabled if screenShake off or reduced-motion preferred)
      const allowShake = settings.screenShake && !(reducedMotionQuery && reducedMotionQuery.matches);
      const shakeMag = allowShake ? engine.cameraShake : 0;
      const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * shakeMag * 1.4 : 0;
      const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * shakeMag * 1.4 : 0;

      const viewW = width / cam.zoom;
      const viewH = height / cam.zoom;
      const vfxQuality = settings.vfxQuality || 'high';
      engine.pixelVfx.setFocusPoint(cam.x, cam.y);
      renderer.setViewport(cam.x, cam.y, viewW, viewH);
      renderer.clear(canvas.width, canvas.height);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      const timeSec = engine.elapsedTime;

      // Layer 1: Atmospheric Themed Arena Ground, Terrain Patches, Props, Boundary & Motes
      renderer.drawArenaEnvironment(engine.arenaWorld, cam.x, cam.y, viewW, viewH, timeSec);
      renderer.drawPixelVfxLayer(engine.pixelVfx, 'background');

      // Layer 2: Elemental Trail Hazards & World Ability Zones (Frost Field, Gravity Well, Thunder Strike, Pulse Wave)
      renderer.drawTrailHazards(engine.trailHazards);
      renderer.drawAbilityZones(engine.abilityZones, timeSec);

      // Layer 3: Collectibles & Smooth Magnetic Collection Arcs
      renderer.drawFood(engine.foods);
      renderer.drawCollectingOrbs(engine.collectingOrbs);

      // Layer 4: Carved Monolith Obstacles & Shield Orbs
      renderer.drawObstacles(engine.obstacles, engine.arenaTheme, timeSec);
      renderer.drawShields(engine.shields);

      // Layer 5: World-Space Crisp Pixel VFX (orb pops, death dissolutions, world skill impacts)
      renderer.drawPixelVfxLayer(engine.pixelVfx, 'world');

      // Layer 6: Ninja Shadow Clones, Explosions & Legacy Particles
      renderer.drawShadowClones(engine.shadowClones, timeSec);
      renderer.drawExplosions(engine.explosions);
      renderer.drawParticles(engine.particles);

      // Layer 7: Behind-Snake Pixel VFX (movement-reactive trails, boost streaks, respawn halos)
      renderer.drawPixelVfxLayer(engine.pixelVfx, 'snake-behind');

      // Layer 8: All 3D Armored Serpents + 16 Bespoke Elemental Auras + Signature Skill Visuals
      for (let i = 0; i < engine.snakes.length; i++) {
        renderer.drawSnake(engine.snakes[i], engine.snakes, timeSec, vfxQuality, cam.x, cam.y);
      }

      // Layer 9: Above-Snake & Foreground Crisp Pixel VFX (skill bursts, deflects, level-up celebrations)
      renderer.drawPixelVfxLayer(engine.pixelVfx, 'snake-above');
      renderer.drawPixelVfxLayer(engine.pixelVfx, 'foreground');

      // Layer 10: Crisp World Popups
      renderer.drawDamagePopups(engine.damagePopups);

      ctx.restore();

      // Subtle atmospheric edge vignette (lightweight radial depth framing, zero gameplay obstruction)
      ctx.save();
      ctx.scale(dpr, dpr);
      const vig = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.36,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.78
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(4, 7, 11, 0.32)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // 3. Throttled HUD Synchronization (~11Hz)
      if (currentTime - lastHudUpdate > 90) {
        lastHudUpdate = currentTime;
        setPlayerSnake(engine.playerSnake ? { ...engine.playerSnake } : null);
        setAllSnakes([...engine.snakes]);
        setShields([...engine.shields]);
        setLeaderboard(engine.getLeaderboard());
        setKillFeed([...engine.killFeed]);
        setFeedbackBanners([...engine.feedbackBanners]);
        setCurrentWave(engine.currentWave);
        setWaveAnnouncement(engine.waveAnnouncement);
        setPelletRushTimer(engine.pelletRushTimer);
        setWaveEnemiesRemaining(engine.waveEnemiesRemaining);
        setBossRaidInfo(engine.getBossRaidInfo());
        setBountyInfo(engine.getBountyInfo());
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      resizeObserver.disconnect();
    };
  }, [engine]);

  // Desktop Mouse Steering
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!canvasRef.current || !engine.playerSnake || engine.playerSnake.isDead) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const dx = e.clientX - rect.width / 2;
      const dy = e.clientY - rect.height / 2;
      if (Math.hypot(dx, dy) > 18) {
        engine.setPlayerSteering(Math.atan2(dy, dx));
      }
    },
    [engine]
  );

  // Classic Snake.io Desktop Pointer Controls: Left-hold = Boost, Right-click = Signature Skill
  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement)?.closest('button')) return;
      if (e.button === 0) {
        engine.setPlayerBoosting(true);
      } else if (e.button === 2) {
        engine.triggerPlayerAbility();
      }
    },
    [engine]
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.button === 0) {
        engine.setPlayerBoosting(false);
      }
    },
    [engine]
  );

  const handleSteer = useCallback(
    (angle: number) => engine.setPlayerSteering(angle),
    [engine]
  );

  const handleBoostStart = useCallback(() => engine.setPlayerBoosting(true), [engine]);
  const handleBoostEnd = useCallback(() => engine.setPlayerBoosting(false), [engine]);
  const handleAbility = useCallback(() => {
    engine.triggerPlayerAbility();
  }, [engine]);

  // Desktop Keyboard Shortcuts: Space / Shift = Boost, E / F = Signature Skill
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'e' || e.key === 'E' || e.key === 'f' || e.key === 'F') {
        engine.triggerPlayerAbility();
      } else if (e.code === 'Space' || e.key === 'Shift') {
        engine.setPlayerBoosting(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Shift') {
        engine.setPlayerBoosting(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [engine]);

  return (
    <div
      id="game-canvas-container"
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onContextMenu={(e) => e.preventDefault()}
      className="relative w-full h-full overflow-hidden bg-[#05080A] select-none touch-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full cursor-crosshair" />

      <GameHud
        player={playerSnake}
        snakes={allSnakes}
        obstacles={engine.obstacles}
        shields={shields}
        worldSize={engine.worldSize}
        leaderboard={leaderboard}
        killFeed={killFeed}
        feedbackBanners={feedbackBanners}
        gameMode={engine.gameMode}
        wave={currentWave}
        waveAnnouncement={waveAnnouncement}
        pelletRushTimer={pelletRushTimer}
        enemiesRemaining={waveEnemiesRemaining}
        bossRaidInfo={bossRaidInfo}
        bountyInfo={bountyInfo}
        selectedAvatarId={selectedAvatarId}
        onTriggerEmote={(emoteId) => engine.triggerEmote('player', emoteId)}
        onSteer={handleSteer}
        onAbility={handleAbility}
        onBoostStart={handleBoostStart}
        onBoostEnd={handleBoostEnd}
        onExitToLobby={onExitToLobby}
        onOpenLeaderboard={onOpenLeaderboard}
        onOpenMissions={onOpenMissions}
      />
    </div>
  );
};
