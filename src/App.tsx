import { useCallback, useEffect, useRef, useState } from 'react';
import { ChakravyuhEngine } from './game/engine';
import { warAudio } from './game/audio';
import {
  AGNEYA_MAX_CHARGES,
  ArrowStyleId,
  DIVYASTRA_CONFIGS,
  DivyastraId,
  DifficultyMode,
  HudSnapshot,
  LEVEL_CONFIGS,
  LevelId,
  SavedStats,
  TOTAL_GUARDIANS,
} from './game/types';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHud } from './components/GameHud';
import { GuideModal } from './components/GuideModal';
import { StatusModal } from './components/StatusModal';
import { OfflineBanner } from './components/PWAInstallButton';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE_MENU',
  difficulty: 'medium',
  level: 1,
  hp: 185,
  maxHp: 185,
  shieldHp: 100,
  shieldMaxHp: 100,
  shieldActive: false,
  shieldBroken: false,
  shieldRecoverPct: 1,
  dashCharge: 1,
  agneyaCharges: AGNEYA_MAX_CHARGES,
  agneyaMaxCharges: AGNEYA_MAX_CHARGES,
  activeDivyastra: 'agneyastra',
  divyastraCharges: {
    agneyastra: DIVYASTRA_CONFIGS.agneyastra.maxCharges,
    brahmastra: DIVYASTRA_CONFIGS.brahmastra.maxCharges,
    narayanastra: DIVYASTRA_CONFIGS.narayanastra.maxCharges,
    vasavi: DIVYASTRA_CONFIGS.vasavi.maxCharges,
    nagastra: DIVYASTRA_CONFIGS.nagastra.maxCharges,
    varunastra: DIVYASTRA_CONFIGS.varunastra.maxCharges,
    vayavyastra: DIVYASTRA_CONFIGS.vayavyastra.maxCharges,
  },
  enemyDivyastraLeft: 7,
  arrowStyle: 'suvarna',
  score: 0,
  bestScore: 0,
  currentTier: 0,
  deepestTier: 0,
  defeatedCount: 0,
  totalGuardians: TOTAL_GUARDIANS,
  elapsedSec: 0,
  sealedTier: 0,
  shotNumber: 1,
  eventBannerGu: null,
  activeBoss: null,
  muted: warAudio.isMuted(),
  combo: 0,
};

const INITIAL_STATS: SavedStats = {
  bestScore: 0,
  bestTimeSec: null,
  highestTier: 0,
  victories: 0,
  highestLevelCleared: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ChakravyuhEngine | null>(null);
  const touchStateRef = useRef({ moveX: 0, moveY: 0, fire: false });
  const pausedByGuideRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [stats, setStats] = useState<SavedStats>(INITIAL_STATS);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new ChakravyuhEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onStatsUpdate: (nextStats) => setStats(nextStats),
    });

    engineRef.current = engine;
    const loaded = engine.getSavedStats();
    setStats(loaded);
    setHud((prev) => ({
      ...prev,
      bestScore: loaded.bestScore,
      muted: warAudio.isMuted(),
    }));

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Allow Enter / Space to start from Title Screen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (guideOpen) {
        if (e.key === 'Escape') {
          setGuideOpen(false);
          if (pausedByGuideRef.current) {
            pausedByGuideRef.current = false;
            engineRef.current?.togglePause();
          }
        }
        return;
      }

      if (hud.state === 'TITLE_MENU' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        engineRef.current?.startGame();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideOpen, hud.state]);

  const handleStart = useCallback(() => {
    setGuideOpen(false);
    pausedByGuideRef.current = false;
    engineRef.current?.startGame();
  }, []);

  const handleSelectDifficulty = useCallback((mode: DifficultyMode) => {
    engineRef.current?.setDifficulty(mode);
  }, []);

  const handleSelectLevel = useCallback((level: LevelId) => {
    engineRef.current?.setLevel(level);
  }, []);

  const handleNextLevel = useCallback(() => {
    setGuideOpen(false);
    pausedByGuideRef.current = false;
    engineRef.current?.startNextLevel();
  }, []);

  const handlePauseToggle = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleHome = useCallback(() => {
    setGuideOpen(false);
    pausedByGuideRef.current = false;
    engineRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    const muted = engineRef.current?.toggleMute();
    if (typeof muted === 'boolean') {
      setHud((prev) => ({ ...prev, muted }));
    }
  }, []);

  const handleOpenGuide = useCallback(() => {
    if (hud.state === 'PLAYING') {
      pausedByGuideRef.current = true;
      engineRef.current?.togglePause();
    }
    setGuideOpen(true);
  }, [hud.state]);

  const handleCloseGuide = useCallback(() => {
    setGuideOpen(false);
    if (pausedByGuideRef.current) {
      pausedByGuideRef.current = false;
      engineRef.current?.togglePause();
    }
  }, []);

  const handleTouchMove = useCallback((x: number, y: number) => {
    touchStateRef.current.moveX = x;
    touchStateRef.current.moveY = y;
    engineRef.current?.setTouchControls(x, y, touchStateRef.current.fire);
  }, []);

  const handleTouchFire = useCallback((firing: boolean) => {
    touchStateRef.current.fire = firing;
    engineRef.current?.setTouchControls(
      touchStateRef.current.moveX,
      touchStateRef.current.moveY,
      firing
    );
  }, []);

  const handleTouchDash = useCallback(() => {
    engineRef.current?.triggerTouchDash();
  }, []);

  const handleTouchShield = useCallback((active: boolean) => {
    engineRef.current?.setTouchShield(active);
  }, []);

  const handleTouchAgneya = useCallback(() => {
    engineRef.current?.triggerAgneyaAstra();
  }, []);

  const handleSelectArrowStyle = useCallback((style: ArrowStyleId) => {
    engineRef.current?.setArrowStyle(style);
  }, []);

  const handleSelectDivyastra = useCallback((id: DivyastraId) => {
    engineRef.current?.setDivyastra(id);
  }, []);

  return (
    <main
      className="relative h-screen w-screen overflow-hidden transition-colors duration-300"
      style={{ backgroundColor: LEVEL_CONFIGS[hud.level].theme.groundBase }}
    >
      {/* Isolated full-viewport 60fps Canvas */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-crosshair touch-none"
        aria-label="ચક્રવ્યૂહ ૭૨ યુદ્ધ મેદાન"
      />

      {hud.state === 'TITLE_MENU' && (
        <TitleOverlay
          onStart={handleStart}
          onOpenGuide={handleOpenGuide}
          muted={hud.muted}
          onToggleMute={handleToggleMute}
          stats={stats}
          difficulty={hud.difficulty}
          level={hud.level}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectLevel={handleSelectLevel}
        />
      )}

      {hud.state === 'PLAYING' && (
        <GameHud
          hud={hud}
          onPause={handlePauseToggle}
          onToggleMute={handleToggleMute}
          onOpenGuide={handleOpenGuide}
          onTouchMove={handleTouchMove}
          onTouchFire={handleTouchFire}
          onTouchDash={handleTouchDash}
          onTouchShield={handleTouchShield}
          onTouchAgneya={handleTouchAgneya}
          onSelectArrowStyle={handleSelectArrowStyle}
          onSelectDivyastra={handleSelectDivyastra}
        />
      )}

      {!guideOpen && (
        <StatusModal
          hud={hud}
          stats={stats}
          onResume={handlePauseToggle}
          onRestart={handleStart}
          onNextLevel={handleNextLevel}
          onHome={handleHome}
        />
      )}

      <GuideModal open={guideOpen} onClose={handleCloseGuide} />
      <OfflineBanner />
    </main>
  );
}
