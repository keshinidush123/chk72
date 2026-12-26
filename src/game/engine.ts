import { warAudio } from './audio';
import {
  AGNEYA_MAX_CHARGES,
  ARROW_STYLE_ORDER,
  ARROW_STYLES,
  ArrowStyleId,
  DIFFICULTY_CONFIGS,
  DIVYASTRA_CONFIGS,
  DIVYASTRA_PLAYABLE_ORDER,
  DivyastraId,
  DifficultyMode,
  GameState,
  HudSnapshot,
  LEVEL_CONFIGS,
  LevelId,
  SavedStats,
  STORAGE_KEY,
  TIER_DEFINITIONS,
  TierDefinition,
  TOTAL_GUARDIANS,
} from './types';

interface GuardianEntity {
  id: number;
  tier: number; // 1..7
  tierDef: TierDefinition;
  angleOffset: number; // angle relative to ring rotation
  radiusFrac: number; // 0..1 within ring thickness
  hp: number;
  maxHp: number;
  isHero: boolean;
  nameGu: string;
  role: 'guard' | 'maharathi' | 'gatekeeper' | 'sovereign';
  weapon: 'bow' | 'mace' | 'spear' | 'chakra';
  fireTimer: number;
  windupTimer: number; // >0 when telegraphing a shot
  hitFlash: number;
  alive: boolean;
  triCluster: boolean; // represents 3 of Dhritarashtra's 30 sons on Tier 4
  radius: number;
  worldX: number;
  worldY: number;
  // Dynamic repositioning within ring band (Tier 7 Duryodhana stays strictly motionless!)
  baseRadiusFrac: number;
  patrolPhase: number;
  patrolSpeed: number;
  patrolAmp: number;
  strafeDir: number;
  // Breakable shield (ઢાલ) for named Maharathis & sovereign
  shieldHp: number;
  shieldMaxHp: number;
  shieldBroken: boolean;
  shieldHitFlash: number;
  shieldAngle: number;
}

interface GateEntity {
  tier: number;
  angleOffset: number;
  halfWidthRad: number;
  hp: number;
  maxHp: number;
  breached: boolean;
  hitFlash: number;
}

interface Projectile {
  active: boolean;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  damage: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
  kind:
    | 'arrow'
    | 'spear'
    | 'chakra'
    | 'agneya_main'
    | 'agneya_shard'
    | 'brahma_orb'
    | 'vasavi_spear'
    | 'naga_serpent'
    | 'varuna_wave'
    | 'vayu_cyclone'
    | 'narayana_arrow';
  arrowStyle?: ArrowStyleId;
  splitTimer?: number;
  hasSplit?: boolean;
  pierce?: boolean;
  wavePhase?: number;
  pulseTimer?: number;
  hitIds?: Set<number>;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'dust' | 'spark' | 'petal' | 'debris';
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

interface Pickup {
  x: number;
  y: number;
  heal: number;
  life: number;
  bobPhase: number;
}

interface DustCloud {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStatsUpdate?: (stats: SavedStats) => void;
}

const ARENA_MAX_RADIUS = 640;
const PLAYER_RADIUS = 17;
const PLAYER_MAX_HP = 180;
const PLAYER_SPEED = 248;
const DASH_SPEED = 660;
const DASH_DURATION = 0.24;
const DASH_COOLDOWN = 1.45;
const FIRE_COOLDOWN = 0.19;
const GATE_SEAL_DIST_BUFFER = 14;
const PLAYER_SHIELD_MAX_HP = 100;
const PLAYER_SHIELD_REFORGE_SEC = 4.6;
const PLAYER_SHIELD_HALF_ARC = 1.24; // ~142 deg protective front arc
const HERO_SHIELD_HALF_ARC = 0.96; // ~110 deg Maharathi shield arc

export class ChakravyuhEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTimestamp = 0;

  private state: GameState = 'TITLE_MENU';
  private difficulty: DifficultyMode = 'medium';
  private level: LevelId = 1;
  private reducedMotion = false;

  // Background offscreen cached parchment texture
  private groundCanvas: HTMLCanvasElement | null = null;
  private groundPattern: CanvasPattern | null = null;

  // Rings & entities
  private ringAngles: number[] = [];
  private guardians: GuardianEntity[] = [];
  private gates: GateEntity[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private pickups: Pickup[] = [];
  private dustClouds: DustCloud[] = [];

  // Player (Abhimanyu)
  private player = {
    x: 0,
    y: -575,
    vx: 0,
    vy: 0,
    heading: Math.PI / 2,
    aimAngle: Math.PI / 2,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: 1,
    invulnTimer: 0,
    hitFlash: 0,
    stridePhase: 0,
    bowPull: 0,
    shieldHp: PLAYER_SHIELD_MAX_HP,
    shieldMaxHp: PLAYER_SHIELD_MAX_HP,
    shieldActive: false,
    shieldBroken: false,
    shieldReforgeTimer: 0,
    shieldRegenDelay: 0,
    shieldHitFlash: 0,
  };

  // Progression & juice
  private score = 0;
  private savedStats: SavedStats = {
    bestScore: 0,
    bestTimeSec: null,
    highestTier: 0,
    victories: 0,
    highestLevelCleared: 0,
  };
  private combo = 0;
  private comboTimer = 0;
  private defeatedCount = 0;
  private elapsedSec = 0;
  private currentTier = 0; // 0 = outside, 1..7
  private deepestTier = 0;
  private sealedTier = 0; // gates of rings <= sealedTier have slammed shut behind player
  private shotNumber = 1;
  private hitstopTimer = 0;
  private shakeMag = 0;
  private drumTimer = 0;
  private drumStep = 0;
  private eventBannerGu: string | null = null;
  private eventBannerTimer = 0;
  private lastHudPush = 0;
  private worldTime = 0;
  private agneyaCharges = AGNEYA_MAX_CHARGES;
  private agneyaCooldown = 0;
  private activeDivyastra: DivyastraId = 'agneyastra';
  private divyastraCharges: Record<DivyastraId, number> = {
    agneyastra: DIVYASTRA_CONFIGS.agneyastra.maxCharges,
    brahmastra: DIVYASTRA_CONFIGS.brahmastra.maxCharges,
    narayanastra: DIVYASTRA_CONFIGS.narayanastra.maxCharges,
    vasavi: DIVYASTRA_CONFIGS.vasavi.maxCharges,
    nagastra: DIVYASTRA_CONFIGS.nagastra.maxCharges,
    varunastra: DIVYASTRA_CONFIGS.varunastra.maxCharges,
    vayavyastra: DIVYASTRA_CONFIGS.vayavyastra.maxCharges,
  };
  private enemyDivyastraUsed = new Set<DivyastraId>();
  private arrowStyle: ArrowStyleId = 'suvarna';

  // Camera
  private camX = 0;
  private camY = 0;
  private camZoom = 0.72;

  // Input state
  private keysHeld = new Set<string>();
  private pointerScreenX = 640;
  private pointerScreenY = 360;
  private pointerDown = false;
  private hasPointerMoved = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchFire = false;
  private touchShield = false;

  // Bound listeners for cleanup
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerUpBound: () => void;
  private handleContextMenuBound: (e: MouseEvent) => void;
  private handleBlurBound: () => void;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.loadSavedStats();
    this.initPools();
    this.initDustClouds();
    this.buildGroundTexture();
    this.resetWorld('TITLE_MENU');

    this.handleResizeBound = this.resize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handleContextMenuBound = (e: MouseEvent) => {
      e.preventDefault();
      if (this.state === 'PLAYING') {
        this.triggerDash();
      }
    };
    this.handleBlurBound = () => {
      this.keysHeld.clear();
      this.pointerDown = false;
      this.touchFire = false;
      this.touchShield = false;
    };

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    this.canvas.addEventListener('pointermove', this.handlePointerMoveBound);
    this.canvas.addEventListener('pointerdown', this.handlePointerDownBound);
    window.addEventListener('pointerup', this.handlePointerUpBound);
    this.canvas.addEventListener('contextmenu', this.handleContextMenuBound);
    window.addEventListener('blur', this.handleBlurBound);

    this.resize();
    this.startLoop();
  }

  private loadSavedStats(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedStats>;
        this.savedStats = {
          bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
          bestTimeSec: typeof parsed.bestTimeSec === 'number' ? parsed.bestTimeSec : null,
          highestTier: typeof parsed.highestTier === 'number' ? parsed.highestTier : 0,
          victories: typeof parsed.victories === 'number' ? parsed.victories : 0,
          highestLevelCleared:
            typeof parsed.highestLevelCleared === 'number' ? parsed.highestLevelCleared : 0,
        };
      }
    } catch {
      // ignore storage errors
    }
    try {
      const savedDiff = localStorage.getItem('chakravyuh72_difficulty');
      if (savedDiff === 'simple' || savedDiff === 'medium' || savedDiff === 'hard') {
        this.difficulty = savedDiff;
      }
    } catch {
      // ignore storage errors
    }
    try {
      const savedArrow = localStorage.getItem('chakravyuh72_arrow_style');
      if (
        savedArrow === 'suvarna' ||
        savedArrow === 'agni' ||
        savedArrow === 'vayu' ||
        savedArrow === 'vajra'
      ) {
        this.arrowStyle = savedArrow;
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveStats(victory: boolean): void {
    let changed = false;
    if (this.score > this.savedStats.bestScore) {
      this.savedStats.bestScore = this.score;
      changed = true;
    }
    if (this.deepestTier > this.savedStats.highestTier) {
      this.savedStats.highestTier = this.deepestTier;
      changed = true;
    }
    if (victory) {
      this.savedStats.victories += 1;
      if (this.level > this.savedStats.highestLevelCleared) {
        this.savedStats.highestLevelCleared = this.level;
      }
      if (
        this.savedStats.bestTimeSec === null ||
        this.elapsedSec < this.savedStats.bestTimeSec
      ) {
        this.savedStats.bestTimeSec = Math.round(this.elapsedSec);
      }
      changed = true;
    }
    if (changed) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.savedStats));
      } catch {
        // ignore storage errors
      }
      this.callbacks.onStatsUpdate?.({ ...this.savedStats });
    }
  }

  public getSavedStats(): SavedStats {
    return { ...this.savedStats };
  }

  private initPools(): void {
    this.projectiles = Array.from({ length: 180 }, () => ({
      active: false,
      fromPlayer: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: 0,
      damage: 0,
      life: 0,
      maxLife: 1,
      radius: 4,
      color: '#fff',
      kind: 'arrow',
      splitTimer: 0,
      hasSplit: false,
    }));

    this.particles = Array.from({ length: 340 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      rotation: 0,
      vRot: 0,
      life: 0,
      maxLife: 1,
      color: '#d9c298',
      kind: 'dust',
    }));
  }

  private initDustClouds(): void {
    this.dustClouds = Array.from({ length: 22 }, () => ({
      x: (Math.random() - 0.5) * 1400,
      y: (Math.random() - 0.5) * 1400,
      r: 85 + Math.random() * 145,
      vx: 8 + Math.random() * 16,
      vy: 4 + Math.random() * 10,
      alpha: 0.05 + Math.random() * 0.065,
    }));
  }

  private buildGroundTexture(): void {
    if (typeof document === 'undefined') return;
    const theme = LEVEL_CONFIGS[this.level].theme;
    const tile = document.createElement('canvas');
    tile.width = 256;
    tile.height = 256;
    const tctx = tile.getContext('2d');
    if (!tctx) return;

    tctx.fillStyle = theme.groundBase;
    tctx.fillRect(0, 0, 256, 256);

    // Subtle Kurukshetra ground grain & pebbles matching current level theme
    for (let i = 0; i < 620; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 0.6 + Math.random() * 1.9;
      tctx.fillStyle =
        i % 3 === 0 ? theme.groundGrainA : i % 3 === 1 ? theme.groundGrainB : theme.groundGrainC;
      tctx.beginPath();
      tctx.arc(x, y, r, 0, Math.PI * 2);
      tctx.fill();
    }

    // Soft wind-blown sand / moonlight streaks
    tctx.strokeStyle = theme.groundStreak;
    tctx.lineWidth = 1;
    for (let i = 0; i < 24; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const len = 18 + Math.random() * 38;
      tctx.beginPath();
      tctx.moveTo(x, y);
      tctx.lineTo(x + len, y + len * 0.25);
      tctx.stroke();
    }

    this.groundCanvas = tile;
    this.groundPattern = this.ctx.createPattern(tile, 'repeat');
  }

  public setDifficulty(mode: DifficultyMode): void {
    this.difficulty = mode;
    try {
      localStorage.setItem('chakravyuh72_difficulty', mode);
    } catch {
      // ignore storage errors
    }
    this.pushHud(true);
  }

  public setArrowStyle(style: ArrowStyleId): void {
    warAudio.unlock();
    if (this.arrowStyle === style) return;
    this.arrowStyle = style;
    try {
      localStorage.setItem('chakravyuh72_arrow_style', style);
    } catch {
      // ignore storage errors
    }
    this.showBanner(`તીર: ${ARROW_STYLES[style].labelGu}`, 1.25);
    this.pushHud(true);
  }

  public cycleArrowStyle(): void {
    const idx = ARROW_STYLE_ORDER.indexOf(this.arrowStyle);
    const next = ARROW_STYLE_ORDER[(idx + 1) % ARROW_STYLE_ORDER.length];
    this.setArrowStyle(next);
  }

  public setDivyastra(id: DivyastraId): void {
    warAudio.unlock();
    if (this.activeDivyastra === id) return;
    this.activeDivyastra = id;
    const cfg = DIVYASTRA_CONFIGS[id];
    const left = this.divyastraCharges[id];
    this.showBanner(
      `${cfg.nameGu} · બાકી ${this.toGujaratiNum(left)}/${this.toGujaratiNum(cfg.maxCharges)}`,
      1.35
    );
    this.pushHud(true);
  }

  public cycleDivyastra(): void {
    const idx = DIVYASTRA_PLAYABLE_ORDER.indexOf(this.activeDivyastra);
    const next = DIVYASTRA_PLAYABLE_ORDER[(idx + 1) % DIVYASTRA_PLAYABLE_ORDER.length];
    this.setDivyastra(next);
  }

  public setLevel(levelId: LevelId): void {
    this.level = levelId;
    this.buildGroundTexture();
    if (this.state === 'TITLE_MENU') {
      this.resetWorld('TITLE_MENU');
    }
    this.pushHud(true);
  }

  public startNextLevel(): void {
    if (this.level < 3) {
      this.level = (this.level + 1) as LevelId;
      this.buildGroundTexture();
    }
    this.startGame();
  }

  public startGame(): void {
    warAudio.unlock();
    this.buildGroundTexture();
    this.resetWorld('PLAYING');
    warAudio.playConch(1.85, this.level === 3 ? 174 : 196);
    const lvl = LEVEL_CONFIGS[this.level];
    this.showBanner(`${lvl.labelGu}: ${lvl.titleGu} — પ્રવેશ કરો!`, 3.1);
    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.keysHeld.clear();
      this.pointerDown = false;
      this.touchFire = false;
      this.pushHud(true);
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.pushHud(true);
    }
  }

  public returnToTitle(): void {
    this.resetWorld('TITLE_MENU');
    this.pushHud(true);
  }

  public toggleMute(): boolean {
    warAudio.unlock();
    const muted = warAudio.toggleMute();
    this.pushHud(true);
    return muted;
  }

  public setTouchControls(moveX: number, moveY: number, fire: boolean): void {
    this.touchMoveX = moveX;
    this.touchMoveY = moveY;
    this.touchFire = fire;
  }

  public setTouchShield(active: boolean): void {
    warAudio.unlock();
    this.touchShield = active;
  }

  public triggerTouchDash(): void {
    warAudio.unlock();
    if (this.state === 'PLAYING') {
      this.triggerDash();
    }
  }

  public triggerAgneyaAstra(): void {
    this.triggerDivyastra();
  }

  private launchDivyastra(
    id: DivyastraId,
    originX: number,
    originY: number,
    angle: number,
    fromPlayer: boolean,
    dmgMult: number
  ): void {
    const a = angle;
    const spawnDist = fromPlayer ? 24 : 26;
    const scale = fromPlayer ? 1 : 0.42 * dmgMult;

    if (id === 'agneyastra') {
      this.spawnProjectile({
        fromPlayer,
        x: originX + Math.cos(a) * spawnDist,
        y: originY + Math.sin(a) * spawnDist,
        vx: Math.cos(a) * (fromPlayer ? 560 : 390),
        vy: Math.sin(a) * (fromPlayer ? 560 : 390),
        angle: a,
        damage: Math.round((fromPlayer ? 52 : 34) * (fromPlayer ? 1 : dmgMult)),
        maxLife: 1.5,
        radius: 9,
        color: '#ff6e1a',
        kind: 'agneya_main',
        splitTimer: fromPlayer ? 0.28 : 0.34,
        hasSplit: false,
      });
      this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 1.5 : 5.5);
      this.shockwaves.push({
        x: originX + Math.cos(a) * 20,
        y: originY + Math.sin(a) * 20,
        radius: 10,
        maxRadius: 62,
        life: 0.3,
        maxLife: 0.3,
        color: 'rgba(255, 130, 32, 0.9)',
        lineWidth: 4,
      });
      for (let i = 0; i < 16; i++) {
        const sa = a + (Math.random() - 0.5) * 0.9;
        const spd = 80 + Math.random() * 145;
        this.spawnParticle(
          originX + Math.cos(a) * 22,
          originY + Math.sin(a) * 22,
          Math.cos(sa) * spd,
          Math.sin(sa) * spd,
          3.5 + Math.random() * 3.5,
          0.3 + Math.random() * 0.2,
          i % 2 === 0 ? '#ffe07a' : '#ff5e1a',
          'spark'
        );
      }
      warAudio.playAgneyaLaunch();
    } else if (id === 'brahmastra') {
      this.spawnProjectile({
        fromPlayer,
        x: originX + Math.cos(a) * spawnDist,
        y: originY + Math.sin(a) * spawnDist,
        vx: Math.cos(a) * (fromPlayer ? 240 : 175),
        vy: Math.sin(a) * (fromPlayer ? 240 : 175),
        angle: a,
        damage: Math.round((fromPlayer ? 96 : 26) * (fromPlayer ? 1 : dmgMult)),
        maxLife: 1.35,
        radius: 26,
        color: '#ffd65c',
        kind: 'brahma_orb',
        pierce: fromPlayer,
        pulseTimer: 0.14,
        hitIds: new Set(),
      });
      this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 2 : 7.5);
      this.shockwaves.push({
        x: originX,
        y: originY,
        radius: 14,
        maxRadius: 115,
        life: 0.42,
        maxLife: 0.42,
        color: 'rgba(255, 224, 108, 0.92)',
        lineWidth: 5,
      });
      warAudio.playBrahmastra();
    } else if (id === 'narayanastra') {
      const count = fromPlayer ? 18 : 11;
      const spread = fromPlayer ? 1.65 : 1.35;
      for (let i = 0; i < count; i++) {
        const frac = i / (count - 1) - 0.5;
        const na = a + frac * spread + (Math.random() - 0.5) * 0.04;
        const spd = (fromPlayer ? 610 : 340) + (Math.random() - 0.5) * 60;
        this.spawnProjectile({
          fromPlayer,
          x: originX + Math.cos(na) * 20,
          y: originY + Math.sin(na) * 20,
          vx: Math.cos(na) * spd,
          vy: Math.sin(na) * spd,
          angle: na,
          damage: Math.max(10, Math.round(28 * scale)),
          maxLife: 1.25,
          radius: 6,
          color: '#ffd259',
          kind: 'narayana_arrow',
        });
      }
      this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 1.5 : 5);
      this.shockwaves.push({
        x: originX,
        y: originY,
        radius: 12,
        maxRadius: 90,
        life: 0.34,
        maxLife: 0.34,
        color: 'rgba(255, 206, 84, 0.88)',
        lineWidth: 4,
      });
      warAudio.playNarayanastra();
    } else if (id === 'vasavi') {
      this.spawnProjectile({
        fromPlayer,
        x: originX + Math.cos(a) * spawnDist,
        y: originY + Math.sin(a) * spawnDist,
        vx: Math.cos(a) * (fromPlayer ? 980 : 620),
        vy: Math.sin(a) * (fromPlayer ? 980 : 620),
        angle: a,
        damage: Math.round((fromPlayer ? 185 : 42) * (fromPlayer ? 1 : dmgMult)),
        maxLife: 1.15,
        radius: 14,
        color: '#fff6b0',
        kind: 'vasavi_spear',
        pierce: fromPlayer,
        hitIds: new Set(),
      });
      this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 2.5 : 9.5);
      if (fromPlayer) this.hitstopTimer = 0.05;
      this.shockwaves.push({
        x: originX + Math.cos(a) * 20,
        y: originY + Math.sin(a) * 20,
        radius: 12,
        maxRadius: 120,
        life: 0.32,
        maxLife: 0.32,
        color: 'rgba(230, 244, 255, 0.96)',
        lineWidth: 6,
      });
      for (let i = 0; i < 22; i++) {
        const sa = a + (Math.random() - 0.5) * 0.6;
        const spd = 110 + Math.random() * 230;
        this.spawnParticle(
          originX + Math.cos(a) * 24,
          originY + Math.sin(a) * 24,
          Math.cos(sa) * spd,
          Math.sin(sa) * spd,
          3.5 + Math.random() * 3,
          0.32,
          i % 2 === 0 ? '#ffffff' : '#ffe88a',
          'spark'
        );
      }
      warAudio.playVasavi();
    } else if (id === 'nagastra') {
      const serpents = fromPlayer ? [-1, 1] : [0];
      for (const k of serpents) {
        const sa = a + k * 0.14;
        const spd = fromPlayer ? 440 : 305;
        this.spawnProjectile({
          fromPlayer,
          x: originX + Math.cos(sa) * 22,
          y: originY + Math.sin(sa) * 22,
          vx: Math.cos(sa) * spd,
          vy: Math.sin(sa) * spd,
          angle: sa,
          damage: Math.round((fromPlayer ? 62 : 24) * (fromPlayer ? 1 : dmgMult)),
          maxLife: 1.85,
          radius: 9,
          color: '#4de07e',
          kind: 'naga_serpent',
          wavePhase: k > 0 ? Math.PI : 0,
          pierce: false,
        });
      }
      this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 1.5 : 4.5);
      warAudio.playNagastra();
    } else if (id === 'varunastra') {
      const count = fromPlayer ? 11 : 7;
      const spread = fromPlayer ? 1.3 : 1.05;
      for (let i = 0; i < count; i++) {
        const frac = i / (count - 1) - 0.5;
        const wa = a + frac * spread;
        const spd = fromPlayer ? 410 : 285;
        this.spawnProjectile({
          fromPlayer,
          x: originX + Math.cos(wa) * 24,
          y: originY + Math.sin(wa) * 24,
          vx: Math.cos(wa) * spd,
          vy: Math.sin(wa) * spd,
          angle: wa,
          damage: Math.max(9, Math.round(24 * scale)),
          maxLife: 1.15,
          radius: 13,
          color: '#4fc3ff',
          kind: 'varuna_wave',
          pierce: fromPlayer,
          hitIds: new Set(),
        });
      }
      this.shockwaves.push({
        x: originX,
        y: originY,
        radius: 16,
        maxRadius: 118,
        life: 0.38,
        maxLife: 0.38,
        color: 'rgba(84, 198, 255, 0.85)',
        lineWidth: 5,
      });
      warAudio.playVarunastra();
    } else if (id === 'vayavyastra') {
      const spd = fromPlayer ? 290 : 215;
      this.spawnProjectile({
        fromPlayer,
        x: originX + Math.cos(a) * 32,
        y: originY + Math.sin(a) * 32,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        angle: a,
        damage: Math.round((fromPlayer ? 32 : 18) * (fromPlayer ? 1 : dmgMult)),
        maxLife: 1.45,
        radius: 42,
        color: '#c9e6ea',
        kind: 'vayu_cyclone',
        pierce: fromPlayer,
        hitIds: new Set(),
      });
      this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 1.5 : 5);
      warAudio.playVayavyastra();
    }
  }

  public triggerDivyastra(): void {
    warAudio.unlock();
    if (this.state !== 'PLAYING') return;
    const id = this.activeDivyastra;
    const cfg = DIVYASTRA_CONFIGS[id];
    const charges = this.divyastraCharges[id];

    if (charges <= 0) {
      this.showBanner(
        `${cfg.nameGu} પૂરું થઈ ગયું (૦/${this.toGujaratiNum(cfg.maxCharges)})`,
        1.5
      );
      return;
    }
    if (this.agneyaCooldown > 0) return;

    const p = this.player;
    this.divyastraCharges[id] -= 1;
    if (id === 'agneyastra') {
      this.agneyaCharges = this.divyastraCharges.agneyastra;
    }
    this.agneyaCooldown = 0.6;
    p.bowPull = 1;

    this.launchDivyastra(id, p.x, p.y, p.aimAngle, true, 1.0);
    const left = this.divyastraCharges[id];
    this.showBanner(
      `${cfg.nameGu}! · બાકી ${this.toGujaratiNum(left)}/${this.toGujaratiNum(cfg.maxCharges)}`,
      2.1
    );
    this.pushHud(true);
  }

  private tryFireEnemyDivyastra(g: GuardianEntity, baseAngle: number, dmgMult: number): boolean {
    if (!g.isHero || this.enemyDivyastraUsed.size >= DIVYASTRA_PLAYABLE_ORDER.length) return false;
    const dist = Math.hypot(this.player.x - g.worldX, this.player.y - g.worldY);
    if (dist > 345 || Math.random() > 0.34) return false;

    const signatureMap: Record<string, DivyastraId[]> = {
      'ભૂરિશ્રવા': ['varunastra'],
      'જયદ્રથ': ['vayavyastra'],
      'અશ્વત્થામા': ['brahmastra', 'narayanastra'],
      'કર્ણ': ['vasavi', 'nagastra'],
      'કૃપ': ['agneyastra'],
    };

    const preferred = signatureMap[g.nameGu] ?? [];
    let chosen: DivyastraId | null = null;
    for (const cid of preferred) {
      if (!this.enemyDivyastraUsed.has(cid)) {
        chosen = cid;
        break;
      }
    }

    // Allow Duryodhana/Shalya/Dushasana to deploy remaining unused Divyastras once
    if (!chosen && (g.nameGu === 'શલ્ય' || g.nameGu === 'દુઃશાસન' || g.nameGu === 'દુર્યોધન')) {
      for (const cid of DIVYASTRA_PLAYABLE_ORDER) {
        if (!this.enemyDivyastraUsed.has(cid)) {
          chosen = cid;
          break;
        }
      }
    }

    if (!chosen) return false;
    this.enemyDivyastraUsed.add(chosen);
    const cfg = DIVYASTRA_CONFIGS[chosen];
    this.launchDivyastra(chosen, g.worldX, g.worldY, baseAngle, false, dmgMult);
    this.showBanner(`${g.nameGu} એ ${cfg.nameGu} છોડ્યું!`, 2.4);
    this.pushHud(true);
    return true;
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    this.canvas.removeEventListener('pointermove', this.handlePointerMoveBound);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
    window.removeEventListener('pointerup', this.handlePointerUpBound);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenuBound);
    window.removeEventListener('blur', this.handleBlurBound);
  }

  private resetWorld(nextState: GameState): void {
    this.state = nextState;
    this.ringAngles = TIER_DEFINITIONS.map((t) => (t.tier === 7 ? 0 : (t.tier - 1) * 0.42));
    this.guardians = [];
    this.gates = [];
    this.shockwaves = [];
    this.pickups = [];

    for (const p of this.projectiles) p.active = false;
    for (const pt of this.particles) pt.active = false;

    const diffCfg = DIFFICULTY_CONFIGS[this.difficulty];
    const lvlCfg = LEVEL_CONFIGS[this.level];
    const enemyHpScale = diffCfg.enemyHpMult * lvlCfg.enemyHpMult;
    const shieldScale = diffCfg.enemyShieldMult * lvlCfg.enemyShieldMult;
    const gateScale = lvlCfg.gateHpMult * (this.difficulty === 'simple' ? 0.8 : this.difficulty === 'hard' ? 1.2 : 1.0);

    let gid = 1;
    for (const def of TIER_DEFINITIONS) {
      // Create breachable lotus gates / seams
      if (def.gateCount > 0) {
        const startAngle = def.tier === 1 ? -Math.PI / 2 - this.ringAngles[0] : -Math.PI / 2;
        for (let g = 0; g < def.gateCount; g++) {
          const angleOffset = startAngle + (g * Math.PI * 2) / def.gateCount;
          const gateHp = Math.round(def.gateMaxHp * gateScale);
          this.gates.push({
            tier: def.tier,
            angleOffset,
            halfWidthRad: def.tier <= 2 ? 0.145 : def.tier <= 4 ? 0.185 : 0.225,
            hp: gateHp,
            maxHp: gateHp,
            breached: false,
            hitFlash: 0,
          });
        }
      }

      // Named heroes strictly from Drona Parva PDF
      const heroAngles = new Set<number>();
      for (const h of def.heroes) {
        heroAngles.add(h.angleOffset);
        const baseHeroShield = def.tier === 7 ? 150 : h.role === 'gatekeeper' ? 115 : 85;
        const heroShieldMax = Math.round(baseHeroShield * shieldScale);
        const heroHp = Math.round(h.hp * enemyHpScale);
        this.guardians.push({
          id: gid++,
          tier: def.tier,
          tierDef: def,
          angleOffset: h.angleOffset,
          radiusFrac: def.tier === 7 ? 0 : 0.5,
          hp: heroHp,
          maxHp: heroHp,
          isHero: true,
          nameGu: h.nameGu,
          role: h.role,
          weapon: h.weapon,
          fireTimer: (1.0 + Math.random() * 1.1) * diffCfg.enemyFireIntervalMult * lvlCfg.enemyFireIntervalMult,
          windupTimer: 0,
          hitFlash: 0,
          alive: true,
          triCluster: false,
          radius: def.tier === 7 ? 26 : h.role === 'gatekeeper' ? 20 : 18,
          worldX: 0,
          worldY: 0,
          baseRadiusFrac: def.tier === 7 ? 0 : 0.5,
          patrolPhase: Math.random() * Math.PI * 2,
          patrolSpeed: def.tier === 7 ? 0 : 1.15 + Math.random() * 0.45,
          patrolAmp: def.tier === 7 ? 0 : 0.24,
          strafeDir: Math.random() < 0.5 ? 1 : -1,
          shieldHp: heroShieldMax,
          shieldMaxHp: heroShieldMax,
          shieldBroken: false,
          shieldHitFlash: 0,
          shieldAngle: -Math.PI / 2,
        });
      }

      // Remaining formation units so sum across all 7 tiers === 72
      const remainingGuards = def.unitCount - def.heroes.length;
      for (let i = 0; i < remainingGuards; i++) {
        // Space guards evenly, nudging away from hero positions slightly
        let angle = ((i + 0.5) * Math.PI * 2) / remainingGuards;
        if (def.heroes.length > 0) {
          angle += 0.28;
        }
        const baseR = i % 2 === 0 ? 0.34 : 0.66;
        const gHp = Math.round(def.guardHp * enemyHpScale);
        this.guardians.push({
          id: gid++,
          tier: def.tier,
          tierDef: def,
          angleOffset: angle,
          radiusFrac: baseR,
          hp: gHp,
          maxHp: gHp,
          isHero: false,
          nameGu: def.tier === 4 ? 'કૌરવ પુત્રો' : def.tier === 1 ? 'રાજા' : def.tier === 2 ? 'રાજકુમાર' : 'યોદ્ધો',
          role: 'guard',
          weapon: def.tier === 2 || def.tier === 4 ? 'spear' : 'bow',
          fireTimer: (1.1 + Math.random() * def.fireInterval) * diffCfg.enemyFireIntervalMult * lvlCfg.enemyFireIntervalMult,
          windupTimer: 0,
          hitFlash: 0,
          alive: true,
          triCluster: def.tier === 4,
          radius: def.tier === 4 ? 14 : 12.5,
          worldX: 0,
          worldY: 0,
          baseRadiusFrac: baseR,
          patrolPhase: Math.random() * Math.PI * 2,
          patrolSpeed: 0.9 + Math.random() * 0.7,
          patrolAmp: 0.2,
          strafeDir: i % 2 === 0 ? 1 : -1,
          shieldHp: 0,
          shieldMaxHp: 0,
          shieldBroken: true,
          shieldHitFlash: 0,
          shieldAngle: 0,
        });
      }
    }

    this.player = {
      x: 0,
      y: -572,
      vx: 0,
      vy: 0,
      heading: Math.PI / 2,
      aimAngle: Math.PI / 2,
      hp: diffCfg.playerHp,
      maxHp: diffCfg.playerHp,
      fireTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 0,
      dashDirY: 1,
      invulnTimer: 0,
      hitFlash: 0,
      stridePhase: 0,
      bowPull: 0,
      shieldHp: diffCfg.playerShieldHp,
      shieldMaxHp: diffCfg.playerShieldHp,
      shieldActive: false,
      shieldBroken: false,
      shieldReforgeTimer: 0,
      shieldRegenDelay: 0,
      shieldHitFlash: 0,
    };

    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.defeatedCount = 0;
    this.elapsedSec = 0;
    this.currentTier = 0;
    this.deepestTier = 0;
    this.sealedTier = 0;
    this.shotNumber = 1;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.drumTimer = 0.6;
    this.drumStep = 0;
    this.eventBannerGu = null;
    this.eventBannerTimer = 0;
    this.agneyaCharges = AGNEYA_MAX_CHARGES;
    this.agneyaCooldown = 0;
    this.divyastraCharges = {
      agneyastra: DIVYASTRA_CONFIGS.agneyastra.maxCharges,
      brahmastra: DIVYASTRA_CONFIGS.brahmastra.maxCharges,
      narayanastra: DIVYASTRA_CONFIGS.narayanastra.maxCharges,
      vasavi: DIVYASTRA_CONFIGS.vasavi.maxCharges,
      nagastra: DIVYASTRA_CONFIGS.nagastra.maxCharges,
      varunastra: DIVYASTRA_CONFIGS.varunastra.maxCharges,
      vayavyastra: DIVYASTRA_CONFIGS.vayavyastra.maxCharges,
    };
    this.enemyDivyastraUsed.clear();

    this.syncGuardianPositions();

    if (nextState === 'TITLE_MENU') {
      this.camX = 0;
      this.camY = 0;
      this.camZoom = this.computeFitZoom(1140);
    } else {
      this.camX = this.player.x * 0.45;
      this.camY = this.player.y * 0.45;
      this.camZoom = this.computeFitZoom(960);
    }
  }

  private computeFitZoom(worldSpan: number): number {
    const minDim = Math.min(this.width, this.height);
    return Math.max(0.45, Math.min(1.12, minDim / worldSpan));
  }

  private resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, rect ? rect.width : window.innerWidth);
    const h = Math.max(320, rect ? rect.height : window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.state === 'TITLE_MENU') {
      this.camZoom = this.computeFitZoom(1160);
    }
  }

  private onKeyDown(e: KeyboardEvent): void {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      e.preventDefault();
    }

    if (key === 'm') {
      this.toggleMute();
      return;
    }

    if (this.state === 'PLAYING') {
      if (key === 'escape' || key === 'p') {
        this.togglePause();
        return;
      }
      if (key === 'shift') {
        this.triggerDash();
      }
      if (key === 'g' || key === 'r' || key === '1') {
        this.triggerAgneyaAstra();
      }
      if (key === 'c') {
        this.cycleArrowStyle();
      }
    } else if (this.state === 'PAUSED') {
      if (key === 'escape' || key === 'p') {
        this.togglePause();
        return;
      }
    }

    this.keysHeld.add(key);
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.key.toLowerCase());
  }

  private onPointerMove(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerScreenX = e.clientX - rect.left;
    this.pointerScreenY = e.clientY - rect.top;
    this.hasPointerMoved = true;
  }

  private onPointerDown(e: PointerEvent): void {
    warAudio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    this.pointerScreenX = e.clientX - rect.left;
    this.pointerScreenY = e.clientY - rect.top;
    this.hasPointerMoved = true;

    if (this.state !== 'PLAYING') return;
    if (e.button === 2) {
      this.triggerDash();
    } else {
      this.pointerDown = true;
    }
  }

  private onPointerUp(): void {
    this.pointerDown = false;
  }

  private screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return {
      x: (sx - this.width / 2) / this.camZoom + this.camX,
      y: (sy - this.height / 2) / this.camZoom + this.camY,
    };
  }

  private showBanner(text: string, duration = 2.6): void {
    this.eventBannerGu = text;
    this.eventBannerTimer = duration;
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt, now);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number, now: number): void {
    this.worldTime += dt;

    // Gentle drifting Kurukshetra dust clouds always animate
    for (const cloud of this.dustClouds) {
      cloud.x += cloud.vx * dt;
      cloud.y += cloud.vy * dt;
      if (cloud.x > 780) cloud.x = -780;
      if (cloud.y > 780) cloud.y = -780;
    }

    if (this.state === 'TITLE_MENU') {
      // Majestic slow aerial rotation of the 7-tier Chakravyuha on Title Screen
      for (let i = 0; i < TIER_DEFINITIONS.length; i++) {
        this.ringAngles[i] += TIER_DEFINITIONS[i].rotSpeed * dt * 0.65;
      }
      this.syncGuardianPositions();
      this.updateParticles(dt);

      // Ambient floating dust / rose petals
      if (Math.random() < dt * 3.5) {
        this.spawnParticle(
          (Math.random() - 0.5) * 900,
          (Math.random() - 0.5) * 900,
          12 + Math.random() * 18,
          6 + Math.random() * 12,
          3 + Math.random() * 4,
          1.4 + Math.random() * 1.6,
          Math.random() < 0.45 ? '#e4b8c8' : '#dfc598',
          Math.random() < 0.45 ? 'petal' : 'dust'
        );
      }

      const targetZoom = this.computeFitZoom(1160);
      this.camX += (0 - this.camX) * dt * 2.5;
      this.camY += (-18 - this.camY) * dt * 2.5;
      this.camZoom += (targetZoom - this.camZoom) * dt * 2.5;
      return;
    }

    if (this.state === 'PAUSED') return;

    if (this.state === 'VICTORY' || this.state === 'GAME_OVER') {
      // Keep gentle world drift on end screens
      if (this.state === 'VICTORY') {
        if (Math.random() < dt * 28) {
          this.spawnParticle(
            (Math.random() - 0.5) * 520,
            (Math.random() - 0.5) * 520,
            (Math.random() - 0.5) * 60,
            -25 - Math.random() * 50,
            4 + Math.random() * 4,
            2.2,
            Math.random() < 0.5 ? '#f5c767' : '#e6a5b8',
            'petal'
          );
        }
      } else {
        for (let i = 0; i < TIER_DEFINITIONS.length; i++) {
          this.ringAngles[i] += TIER_DEFINITIONS[i].rotSpeed * dt * 0.4;
        }
        this.syncGuardianPositions();
      }
      this.updateParticles(dt);
      this.updateShockwaves(dt);
      this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
      return;
    }

    // Hitstop freeze frame for heavy impact juice
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.shakeMag = Math.max(0, this.shakeMag - dt * 22);
      return;
    }

    this.elapsedSec += dt;

    // Rhythmic Dhol (war drum) pulse accelerating gently with deeper tiers
    const drumInterval = Math.max(0.42, 0.92 - this.currentTier * 0.068);
    this.drumTimer -= dt;
    if (this.drumTimer <= 0) {
      this.drumTimer = drumInterval;
      this.drumStep = (this.drumStep + 1) % 4;
      const accent = this.drumStep === 0 || (this.currentTier >= 5 && this.drumStep === 2);
      warAudio.playDrumBeat(0.35 + this.currentTier * 0.09, accent);
    }

    // Event banner timer
    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= dt;
      if (this.eventBannerTimer <= 0) {
        this.eventBannerGu = null;
      }
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    // Rotate the 6 outer Chakravyuha rings (Tier 7 Karnika stays at 0 — Duryodhana never moves)
    const rotMult =
      DIFFICULTY_CONFIGS[this.difficulty].ringSpeedMult * LEVEL_CONFIGS[this.level].ringSpeedMult;
    for (let i = 0; i < TIER_DEFINITIONS.length; i++) {
      this.ringAngles[i] += TIER_DEFINITIONS[i].rotSpeed * dt * rotMult;
    }

    this.updatePlayer(dt);
    this.syncGuardianPositions();
    this.updateGuardians(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateShockwaves(dt);
    this.updateCamera(dt);

    if (now - this.lastHudPush >= 65) {
      this.pushHud(false);
      this.lastHudPush = now;
    }
  }

  private triggerDash(): void {
    if (this.player.dashCooldown > 0 || this.player.dashTimer > 0) return;
    let dx = 0;
    let dy = 0;
    if (this.keysHeld.has('w') || this.keysHeld.has('arrowup')) dy -= 1;
    if (this.keysHeld.has('s') || this.keysHeld.has('arrowdown')) dy += 1;
    if (this.keysHeld.has('a') || this.keysHeld.has('arrowleft')) dx -= 1;
    if (this.keysHeld.has('d') || this.keysHeld.has('arrowright')) dx += 1;
    if (Math.abs(this.touchMoveX) > 0.12 || Math.abs(this.touchMoveY) > 0.12) {
      dx = this.touchMoveX;
      dy = this.touchMoveY;
    }

    const len = Math.hypot(dx, dy);
    if (len > 0.05) {
      this.player.dashDirX = dx / len;
      this.player.dashDirY = dy / len;
    } else {
      this.player.dashDirX = Math.cos(this.player.aimAngle);
      this.player.dashDirY = Math.sin(this.player.aimAngle);
    }

    this.player.dashTimer = DASH_DURATION;
    this.player.dashCooldown = DASH_COOLDOWN;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, DASH_DURATION + 0.08);
    this.player.heading = Math.atan2(this.player.dashDirY, this.player.dashDirX);
    this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 1.5 : 5);
    warAudio.playDash();

    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 14,
      maxRadius: 68,
      life: 0.28,
      maxLife: 0.28,
      color: 'rgba(244, 193, 98, 0.85)',
      lineWidth: 4,
    });

    for (let i = 0; i < 14; i++) {
      const a = Math.atan2(-this.player.dashDirY, -this.player.dashDirX) + (Math.random() - 0.5) * 1.1;
      const spd = 40 + Math.random() * 110;
      this.spawnParticle(
        this.player.x,
        this.player.y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        5 + Math.random() * 5,
        0.45 + Math.random() * 0.25,
        i % 2 === 0 ? '#f4c76b' : '#d2b483',
        i % 3 === 0 ? 'spark' : 'dust'
      );
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.fireTimer = Math.max(0, p.fireTimer - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    this.agneyaCooldown = Math.max(0, this.agneyaCooldown - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt * 4.5);
    p.shieldHitFlash = Math.max(0, p.shieldHitFlash - dt * 5.5);

    // Shield recovery / reforge timers
    if (p.shieldBroken) {
      p.shieldActive = false;
      p.shieldReforgeTimer -= dt;
      if (p.shieldReforgeTimer <= 0) {
        p.shieldBroken = false;
        p.shieldHp = p.shieldMaxHp;
        warAudio.playShieldReady();
        this.showBanner('ઢાલ ફરી તૈયાર છે!', 2.0);
        this.pushHud(true);
      }
    } else {
      const wantsShield =
        this.keysHeld.has('q') ||
        this.keysHeld.has('e') ||
        this.keysHeld.has('f') ||
        this.touchShield;
      p.shieldActive = wantsShield && p.dashTimer <= 0;

      if (p.shieldRegenDelay > 0) {
        p.shieldRegenDelay -= dt;
      } else if (!p.shieldActive && p.shieldHp < p.shieldMaxHp) {
        p.shieldHp = Math.min(p.shieldMaxHp, p.shieldHp + dt * 11);
      }
    }

    // Movement vector
    let ix = 0;
    let iy = 0;
    if (this.keysHeld.has('w') || this.keysHeld.has('arrowup')) iy -= 1;
    if (this.keysHeld.has('s') || this.keysHeld.has('arrowdown')) iy += 1;
    if (this.keysHeld.has('a') || this.keysHeld.has('arrowleft')) ix -= 1;
    if (this.keysHeld.has('d') || this.keysHeld.has('arrowright')) ix += 1;

    if (Math.abs(this.touchMoveX) > 0.08 || Math.abs(this.touchMoveY) > 0.08) {
      ix = this.touchMoveX;
      iy = this.touchMoveY;
    }

    const inputLen = Math.hypot(ix, iy);
    if (inputLen > 1) {
      ix /= inputLen;
      iy /= inputLen;
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDirX * DASH_SPEED;
      p.vy = p.dashDirY * DASH_SPEED;

      // Golden chariot wheel dash cleaves nearby enemies & cracks shields heavily!
      for (const g of this.guardians) {
        if (!g.alive) continue;
        const d = Math.hypot(g.worldX - p.x, g.worldY - p.y);
        if (d < g.radius + PLAYER_RADIUS + 18) {
          this.damageGuardian(g, 34 * dt * 10, true, Math.atan2(p.y - g.worldY, p.x - g.worldX));
        }
      }
      for (const gate of this.gates) {
        if (gate.breached || gate.tier <= this.sealedTier) continue;
        const def = TIER_DEFINITIONS[gate.tier - 1];
        const ringA = this.ringAngles[gate.tier - 1];
        const rMid = (def.innerRadius + def.outerRadius) * 0.5;
        const gx = Math.cos(ringA + gate.angleOffset) * rMid;
        const gy = Math.sin(ringA + gate.angleOffset) * rMid;
        if (Math.hypot(gx - p.x, gy - p.y) < 48) {
          this.damageGate(gate, 95 * dt * 8, gx, gy);
        }
      }

      if (Math.random() < 0.85) {
        this.spawnParticle(
          p.x - p.dashDirX * 14 + (Math.random() - 0.5) * 12,
          p.y - p.dashDirY * 14 + (Math.random() - 0.5) * 12,
          -p.dashDirX * 40,
          -p.dashDirY * 40,
          6 + Math.random() * 4,
          0.35,
          '#f2c464',
          'dust'
        );
      }
    } else {
      const moveSpeed = p.shieldActive ? PLAYER_SPEED * 0.72 : PLAYER_SPEED;
      const targetVx = ix * moveSpeed;
      const targetVy = iy * moveSpeed;
      const blend = Math.min(1, dt * 11);
      p.vx += (targetVx - p.vx) * blend;
      p.vy += (targetVy - p.vy) * blend;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 18) {
      const targetHeading = Math.atan2(p.vy, p.vx);
      const diff = normalizeAngle(targetHeading - p.heading);
      p.heading += diff * Math.min(1, dt * 12);
      p.stridePhase += dt * (speed / 26);

      // Chariot wheel dust trail
      if (Math.random() < dt * 22) {
        const backX = p.x - Math.cos(p.heading) * 18;
        const backY = p.y - Math.sin(p.heading) * 18;
        const sideX = -Math.sin(p.heading) * (Math.random() < 0.5 ? 10 : -10);
        const sideY = Math.cos(p.heading) * (Math.random() < 0.5 ? 10 : -10);
        this.spawnParticle(
          backX + sideX,
          backY + sideY,
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 18,
          4 + Math.random() * 5,
          0.5 + Math.random() * 0.3,
          '#ccb082',
          'dust'
        );
      }
    }

    // Clamp to outer Kurukshetra battlefield perimeter
    const distFromOrigin = Math.hypot(p.x, p.y);
    if (distFromOrigin > ARENA_MAX_RADIUS) {
      const s = ARENA_MAX_RADIUS / distFromOrigin;
      p.x *= s;
      p.y *= s;
    }

    // Ring wall & gate collision + iconic closing-gate seal mechanic
    this.resolveRingCollisions();

    // Update aim toward pointer (or movement/center fallback)
    if (this.hasPointerMoved) {
      const w = this.screenToWorld(this.pointerScreenX, this.pointerScreenY);
      p.aimAngle = Math.atan2(w.y - p.y, w.x - p.x);
    } else if (speed > 20) {
      p.aimAngle = p.heading;
    } else {
      p.aimAngle = Math.atan2(-p.y, -p.x);
    }

    // Firing arrows (lowers fire slightly when shield is fully raised)
    const wantsFire =
      (this.pointerDown || this.keysHeld.has(' ') || this.touchFire) && !p.shieldActive;
    if (wantsFire) {
      p.bowPull = Math.min(1, p.bowPull + dt * 9);
      if (p.fireTimer <= 0) {
        p.fireTimer = ARROW_STYLES[this.arrowStyle].cooldown;
        this.firePlayerArrow();
      }
    } else {
      p.bowPull = Math.max(0, p.bowPull - dt * 8);
    }
  }

  private resolveRingCollisions(): void {
    const p = this.player;
    const dist = Math.hypot(p.x, p.y);
    const angle = Math.atan2(p.y, p.x);

    // Prevent retreating outward through a sealed gate (authentic Drona Parva twist!)
    if (this.sealedTier >= 1) {
      const sealedDef = TIER_DEFINITIONS[this.sealedTier - 1];
      const maxAllowed = sealedDef.innerRadius - PLAYER_RADIUS - 2;
      if (dist > maxAllowed) {
        const s = maxAllowed / Math.max(dist, 0.001);
        p.x *= s;
        p.y *= s;
      }
    }

    // Check solid outer rim of unbreached rings
    const curDist = Math.hypot(p.x, p.y);
    for (let i = 0; i < 6; i++) {
      const def = TIER_DEFINITIONS[i];
      if (def.tier <= this.sealedTier) continue; // already passed inside this ring

      const outerWallR = def.outerRadius;
      const bandTop = outerWallR + PLAYER_RADIUS;
      const bandBot = def.innerRadius;

      // Check if player is aligned with a breached gate OR if all heroes/units in this ring are gone
      const ringA = this.ringAngles[i];
      let throughGate = false;
      for (const gate of this.gates) {
        if (gate.tier !== def.tier || !gate.breached) continue;
        const diff = Math.abs(normalizeAngle(angle - (ringA + gate.angleOffset)));
        if (diff <= gate.halfWidthRad + 0.08) {
          throughGate = true;
          break;
        }
      }

      if (!throughGate) {
        // Allow passage if player cleared at least 1/3 of ring? No — require breaching a gate,
        // and clearly highlight glowing gates so the mechanic is 100% intuitive!
        if (curDist < bandTop && curDist > outerWallR - 14) {
          // Push smoothly outward from solid wall edge
          const s = bandTop / Math.max(curDist, 0.001);
          p.x *= s;
          p.y *= s;
        } else if (curDist <= outerWallR - 14 && curDist > bandBot) {
          // Player slipped between gates somehow; keep sliding smoothly inward!
        }
      }
    }

    // Track current tier & trigger gate seal behind Abhimanyu once he enters deeper!
    const finalDist = Math.hypot(p.x, p.y);
    let newTier = 0;
    for (let i = TIER_DEFINITIONS.length - 1; i >= 0; i--) {
      if (finalDist <= TIER_DEFINITIONS[i].outerRadius) {
        newTier = TIER_DEFINITIONS[i].tier;
        break;
      }
    }
    this.currentTier = newTier;

    if (newTier > this.deepestTier) {
      this.deepestTier = newTier;
      const def = TIER_DEFINITIONS[newTier - 1];
      this.score += newTier * 150;
      warAudio.playTierBreach();
      if (newTier === 7) {
        this.showBanner('કર્ણિકા — સ્થિર દુર્યોધન સામે અંતિમ યુદ્ધ!', 3.6);
      } else {
        this.showBanner(`${def.labelGu} · ${def.defendersGu}`, 2.9);
      }
    }

    // Seal gates strictly behind Abhimanyu once he clears a ring's inner radius
    for (let i = 0; i < 6; i++) {
      const def = TIER_DEFINITIONS[i];
      if (def.tier > this.sealedTier && finalDist < def.innerRadius - GATE_SEAL_DIST_BUFFER) {
        this.sealedTier = def.tier;
        warAudio.playGateSeal();
        this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 3 : 11);
        this.shockwaves.push({
          x: 0,
          y: 0,
          radius: def.innerRadius + 30,
          maxRadius: def.innerRadius + 115,
          life: 0.55,
          maxLife: 0.55,
          color: def.tier === 5 ? 'rgba(150, 40, 32, 0.92)' : 'rgba(182, 118, 42, 0.78)',
          lineWidth: def.tier === 5 ? 9 : 6,
        });
        if (def.tier === 5) {
          this.showBanner('જયદ્રથે પાછળનું દ્વાર બંધ કરી દીધું!', 3.5);
        } else if (def.tier === 1) {
          this.showBanner('પ્રથમ દ્વાર બંધ થયું — હવે માત્ર અંદરની તરફ!', 3.1);
        } else {
          this.showBanner(`સ્તર ${this.toGujaratiNum(def.tier)} નું દ્વાર પાછળ બંધ થયું!`, 2.6);
        }
        // Burst dust along the sealed ring rim
        for (let k = 0; k < 22; k++) {
          const a = (k / 22) * Math.PI * 2;
          this.spawnParticle(
            Math.cos(a) * def.innerRadius,
            Math.sin(a) * def.innerRadius,
            Math.cos(a) * 35,
            Math.sin(a) * 35,
            7 + Math.random() * 5,
            0.65,
            '#c99b5d',
            'dust'
          );
        }
        this.pushHud(true);
      }
    }

    // Update Shot Number (1..6) matching the PDF sequence
    if (this.currentTier === 0) {
      this.shotNumber = 2;
    } else if (this.currentTier <= 2 && this.sealedTier === 0) {
      this.shotNumber = 3;
    } else if (this.sealedTier >= 1 && this.currentTier <= 4) {
      this.shotNumber = 4;
    } else if (this.currentTier >= 5 && this.currentTier < 7) {
      this.shotNumber = 5;
    } else if (this.currentTier === 7) {
      this.shotNumber = 6;
    }

    // Gentle push away from motionless Duryodhana chariot collision
    if (finalDist < 44) {
      const s = 44 / Math.max(finalDist, 0.001);
      p.x *= s;
      p.y *= s;
    }
  }

  private firePlayerArrow(): void {
    const p = this.player;
    const style = ARROW_STYLES[this.arrowStyle];
    const spawnDist = 20;
    const spread = (Math.random() - 0.5) * (style.id === 'vayu' ? 0.025 : 0.04);
    const a = p.aimAngle + spread;
    this.spawnProjectile({
      fromPlayer: true,
      x: p.x + Math.cos(a) * spawnDist,
      y: p.y + Math.sin(a) * spawnDist,
      vx: Math.cos(a) * style.speed,
      vy: Math.sin(a) * style.speed,
      angle: a,
      damage: style.damage,
      maxLife: style.id === 'vayu' ? 1.15 : 1.05,
      radius: style.radius,
      color: style.color,
      kind: 'arrow',
      arrowStyle: style.id,
    });
    warAudio.playArrowShot();
  }

  private syncGuardianPositions(): void {
    for (const g of this.guardians) {
      if (g.tier === 7) {
        // Duryodhana stands COMPLETELY MOTIONLESS at the center (0, 0)
        g.worldX = 0;
        g.worldY = 0;
        continue;
      }
      const def = g.tierDef;
      const ringA = this.ringAngles[g.tier - 1];
      const r = def.innerRadius + (def.outerRadius - def.innerRadius) * g.radiusFrac;
      const a = ringA + g.angleOffset;
      g.worldX = Math.cos(a) * r;
      g.worldY = Math.sin(a) * r;
    }
  }

  private updateGuardians(dt: number): void {
    const p = this.player;
    const playerDist = Math.hypot(p.x, p.y);
    const playerAngle = Math.atan2(p.y, p.x);

    for (const g of this.guardians) {
      if (!g.alive) continue;
      if (g.hitFlash > 0) g.hitFlash = Math.max(0, g.hitFlash - dt * 6);
      if (g.shieldHitFlash > 0) g.shieldHitFlash = Math.max(0, g.shieldHitFlash - dt * 6);

      // Update guardian shield facing toward Abhimanyu
      const targetShieldA = Math.atan2(p.y - g.worldY, p.x - g.worldX);
      g.shieldAngle += normalizeAngle(targetShieldA - g.shieldAngle) * Math.min(1, dt * 6.5);

      // Dynamic warrior repositioning within Tiers 1–6 (Duryodhana at Tier 7 NEVER moves!)
      if (g.tier !== 7) {
        g.patrolPhase += dt * g.patrolSpeed;
        const radialWave = Math.sin(g.patrolPhase) * g.patrolAmp;
        g.radiusFrac = Math.max(0.18, Math.min(0.82, g.baseRadiusFrac + radialWave));

        const dToPlayer = Math.hypot(p.x - g.worldX, p.y - g.worldY);
        if (dToPlayer < 360) {
          const ringA = this.ringAngles[g.tier - 1];
          const worldG = ringA + g.angleOffset;
          const angDiff = normalizeAngle(playerAngle - worldG);
          if (g.isHero) {
            // Named Maharathis actively strafe & reposition toward Abhimanyu's bearing
            const maxStep = 0.34 * dt;
            if (Math.abs(angDiff) > 0.08) {
              g.angleOffset += Math.sign(angDiff) * Math.min(Math.abs(angDiff), maxStep);
            } else {
              // Subtle tactical side-to-side weave at close range
              g.angleOffset += Math.sin(this.worldTime * 2.2 + g.id) * 0.14 * dt;
            }
            if (Math.random() < dt * 4) {
              this.spawnParticle(
                g.worldX + (Math.random() - 0.5) * 10,
                g.worldY + (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 14,
                (Math.random() - 0.5) * 14,
                4,
                0.35,
                '#cdb080',
                'dust'
              );
            }
          } else {
            // Regular soldiers pace laterally along their rotating tier
            g.angleOffset += g.strafeDir * 0.095 * dt;
            if (Math.sin(g.patrolPhase * 0.5) > 0.98) {
              g.strafeDir *= -1;
            }
          }
        } else {
          // Gentle continuous formation pacing even from afar
          g.angleOffset += g.strafeDir * 0.04 * dt;
        }
      }

      // Only engage if Abhimanyu is reasonably close or within adjacent tiers
      const d = Math.hypot(p.x - g.worldX, p.y - g.worldY);
      const activeRange = g.tier === 7 ? 320 : g.isHero ? 360 : 285;
      const withinTier =
        g.tier === 7
          ? playerDist < 205
          : Math.abs(g.tier - Math.max(1, this.currentTier)) <= 1 || d < activeRange;

      if (!withinTier || d > activeRange) {
        g.windupTimer = 0;
        continue;
      }

      if (g.windupTimer > 0) {
        g.windupTimer -= dt;
        if (g.windupTimer <= 0) {
          this.fireGuardianAttack(g);
          g.fireTimer =
            g.tierDef.fireInterval *
            (g.tier === 7 ? 0.88 : g.isHero ? 0.82 : 1.05 + Math.random() * 0.45);
        }
      } else {
        g.fireTimer -= dt;
        if (g.fireTimer <= 0) {
          g.windupTimer = g.isHero ? 0.36 : 0.28; // clear visual telegraph flash!
        }
      }
    }

    for (const gate of this.gates) {
      if (gate.hitFlash > 0) gate.hitFlash = Math.max(0, gate.hitFlash - dt * 6);
    }
  }

  private fireGuardianAttack(g: GuardianEntity): void {
    const p = this.player;
    const baseAngle = Math.atan2(p.y - g.worldY, p.x - g.worldX);
    const spd = g.tierDef.projectileSpeed;

    const lvlCfg = LEVEL_CONFIGS[this.level];
    const dmgMult = DIFFICULTY_CONFIGS[this.difficulty].enemyDamageMult;

    if (g.tier === 7) {
      if (this.tryFireEnemyDivyastra(g, baseAngle, dmgMult)) return;
      // Duryodhana fires a royal radiant chakra volley while staying completely motionless!
      const petals = lvlCfg.duryodhanaPetals;
      const offset = this.worldTime * 0.9;
      for (let i = 0; i < petals; i++) {
        const a = offset + (i * Math.PI * 2) / petals;
        this.spawnProjectile({
          fromPlayer: false,
          x: Math.cos(a) * 28,
          y: Math.sin(a) * 28,
          vx: Math.cos(a) * (spd * 0.82),
          vy: Math.sin(a) * (spd * 0.82),
          angle: a,
          damage: Math.round(18 * dmgMult),
          maxLife: 1.5,
          radius: 7,
          color: '#ff9d3b',
          kind: 'chakra',
        });
      }
      this.shockwaves.push({
        x: 0,
        y: 0,
        radius: 26,
        maxRadius: 118,
        life: 0.4,
        maxLife: 0.4,
        color: 'rgba(235, 134, 42, 0.72)',
        lineWidth: 4,
      });
      return;
    }

    if (g.isHero) {
      if (this.tryFireEnemyDivyastra(g, baseAngle, dmgMult)) return;
      // Named Maharathis fire a crisp arrow/spear fan
      const count = g.role === 'gatekeeper' ? 3 : this.level === 3 ? 3 : 2;
      const spread = 0.22;
      for (let i = 0; i < count; i++) {
        const a = baseAngle + (i - (count - 1) / 2) * spread;
        this.spawnProjectile({
          fromPlayer: false,
          x: g.worldX + Math.cos(a) * (g.radius + 6),
          y: g.worldY + Math.sin(a) * (g.radius + 6),
          vx: Math.cos(a) * (spd * 1.06),
          vy: Math.sin(a) * (spd * 1.06),
          angle: a,
          damage: Math.round((g.role === 'gatekeeper' ? 16 : 14) * dmgMult),
          maxLife: 1.55,
          radius: 5.5,
          color: lvlCfg.theme.isDark ? '#ff7c5c' : '#c94332',
          kind: g.weapon === 'spear' ? 'spear' : 'arrow',
        });
      }
    } else {
      this.spawnProjectile({
        fromPlayer: false,
        x: g.worldX + Math.cos(baseAngle) * (g.radius + 4),
        y: g.worldY + Math.sin(baseAngle) * (g.radius + 4),
        vx: Math.cos(baseAngle) * spd,
        vy: Math.sin(baseAngle) * spd,
        angle: baseAngle,
        damage: Math.round(10 * dmgMult),
        maxLife: 1.45,
        radius: 4.5,
        color: lvlCfg.theme.isDark ? '#f2725c' : '#a33327',
        kind: g.weapon === 'spear' ? 'spear' : 'arrow',
      });
    }
  }

  private spawnProjectile(opts: Omit<Projectile, 'active' | 'life'>): void {
    for (const pr of this.projectiles) {
      if (!pr.active) {
        pr.active = true;
        pr.fromPlayer = opts.fromPlayer;
        pr.x = opts.x;
        pr.y = opts.y;
        pr.vx = opts.vx;
        pr.vy = opts.vy;
        pr.angle = opts.angle;
        pr.damage = opts.damage;
        pr.life = opts.maxLife;
        pr.maxLife = opts.maxLife;
        pr.radius = opts.radius;
        pr.color = opts.color;
        pr.kind = opts.kind;
        pr.arrowStyle = opts.arrowStyle;
        pr.splitTimer = opts.splitTimer ?? 0;
        pr.hasSplit = opts.hasSplit ?? false;
        pr.pierce = opts.pierce ?? false;
        pr.wavePhase = opts.wavePhase ?? 0;
        pr.pulseTimer = opts.pulseTimer ?? 0;
        pr.hitIds = opts.hitIds;
        return;
      }
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    color: string,
    kind: Particle['kind']
  ): void {
    for (const pt of this.particles) {
      if (!pt.active) {
        pt.active = true;
        pt.x = x;
        pt.y = y;
        pt.vx = vx;
        pt.vy = vy;
        pt.size = size;
        pt.rotation = Math.random() * Math.PI * 2;
        pt.vRot = (Math.random() - 0.5) * 6;
        pt.life = maxLife;
        pt.maxLife = maxLife;
        pt.color = color;
        pt.kind = kind;
        return;
      }
    }
  }

  private splitAgneyaArrow(pr: Projectile): void {
    if (pr.hasSplit) return;
    pr.hasSplit = true;

    const shardCount = 7;
    const totalSpread = 1.48; // ~85 degree fiery fan
    const shardSpeed = 620;
    for (let i = 0; i < shardCount; i++) {
      const frac = i / (shardCount - 1) - 0.5;
      const a = pr.angle + frac * totalSpread;
      this.spawnProjectile({
        fromPlayer: pr.fromPlayer,
        x: pr.x + Math.cos(a) * 10,
        y: pr.y + Math.sin(a) * 10,
        vx: Math.cos(a) * (pr.fromPlayer ? shardSpeed : shardSpeed * 0.62),
        vy: Math.sin(a) * (pr.fromPlayer ? shardSpeed : shardSpeed * 0.62),
        angle: a,
        damage: pr.fromPlayer ? 34 : Math.max(10, Math.round(14 * DIFFICULTY_CONFIGS[this.difficulty].enemyDamageMult)),
        maxLife: 0.95,
        radius: 6.5,
        color: i % 2 === 0 ? '#ff9d2e' : '#ff4d1a',
        kind: 'agneya_shard',
        hasSplit: true,
      });
    }

    this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 1.5 : 4.5);
    this.shockwaves.push({
      x: pr.x,
      y: pr.y,
      radius: 8,
      maxRadius: 74,
      life: 0.28,
      maxLife: 0.28,
      color: 'rgba(255, 118, 28, 0.92)',
      lineWidth: 4,
    });

    for (let i = 0; i < 20; i++) {
      const sa = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 165;
      this.spawnParticle(
        pr.x,
        pr.y,
        Math.cos(sa) * spd,
        Math.sin(sa) * spd,
        3.5 + Math.random() * 3.5,
        0.32 + Math.random() * 0.24,
        i % 3 === 0 ? '#fff099' : i % 2 === 0 ? '#ff8b24' : '#d9381e',
        'spark'
      );
    }

    warAudio.playAgneyaSplit();
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;

    for (const pr of this.projectiles) {
      if (!pr.active) continue;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      if (pr.life <= 0) {
        pr.active = false;
        continue;
      }

      // Fiery ember trail & mid-air split for Agneya Astra
      if (pr.kind === 'agneya_main' || pr.kind === 'agneya_shard') {
        if (Math.random() < dt * (pr.kind === 'agneya_main' ? 55 : 26)) {
          this.spawnParticle(
            pr.x - Math.cos(pr.angle) * 8,
            pr.y - Math.sin(pr.angle) * 8,
            (Math.random() - 0.5) * 40,
            (Math.random() - 0.5) * 40,
            pr.kind === 'agneya_main' ? 4.5 + Math.random() * 2.5 : 2.8 + Math.random() * 1.8,
            0.22 + Math.random() * 0.14,
            Math.random() < 0.45 ? '#ffe37a' : '#ff601a',
            'spark'
          );
        }

        if (pr.kind === 'agneya_main' && !pr.hasSplit) {
          pr.splitTimer = (pr.splitTimer ?? 0) - dt;
          if (pr.splitTimer <= 0) {
            this.splitAgneyaArrow(pr);
            pr.active = false;
            continue;
          }
        }
      }

      // Special Divyastra behaviors during flight
      if (pr.kind === 'brahma_orb') {
        pr.angle += dt * 7;
        pr.pulseTimer = (pr.pulseTimer ?? 0) - dt;
        if (Math.random() < dt * 45) {
          const ga = Math.random() * Math.PI * 2;
          this.spawnParticle(
            pr.x + Math.cos(ga) * 20,
            pr.y + Math.sin(ga) * 20,
            Math.cos(ga) * 45,
            Math.sin(ga) * 45,
            4.5,
            0.28,
            '#fff099',
            'spark'
          );
        }
        if (pr.pulseTimer <= 0) {
          pr.pulseTimer = 0.22;
          this.shockwaves.push({
            x: pr.x,
            y: pr.y,
            radius: 16,
            maxRadius: 96,
            life: 0.26,
            maxLife: 0.26,
            color: 'rgba(255, 224, 108, 0.7)',
            lineWidth: 3,
          });
        }
        if (pr.life <= dt * 1.5) {
          // Grand Brahmastra detonation at end of flight (works for both sides!)
          this.shockwaves.push({
            x: pr.x,
            y: pr.y,
            radius: 18,
            maxRadius: 195,
            life: 0.48,
            maxLife: 0.48,
            color: 'rgba(255, 210, 72, 0.96)',
            lineWidth: 6,
          });
          this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 2.5 : 10);
          if (pr.fromPlayer) {
            for (const g of this.guardians) {
              if (!g.alive) continue;
              if (Math.hypot(g.worldX - pr.x, g.worldY - pr.y) <= 185) {
                this.damageGuardian(g, 82, true, Math.atan2(pr.y - g.worldY, pr.x - g.worldX));
              }
            }
            for (const gate of this.gates) {
              if (gate.breached || gate.tier <= this.sealedTier) continue;
              const def = TIER_DEFINITIONS[gate.tier - 1];
              const ga = this.ringAngles[gate.tier - 1] + gate.angleOffset;
              const gx = Math.cos(ga) * (def.outerRadius - 10);
              const gy = Math.sin(ga) * (def.outerRadius - 10);
              if (Math.hypot(gx - pr.x, gy - pr.y) <= 185) {
                this.damageGate(gate, 95, gx, gy);
              }
            }
          } else {
            const dp = Math.hypot(p.x - pr.x, p.y - pr.y);
            if (dp <= 165 && p.invulnTimer <= 0) {
              this.damagePlayer(Math.round(24 * DIFFICULTY_CONFIGS[this.difficulty].enemyDamageMult));
            }
          }
          for (let k = 0; k < 34; k++) {
            const ka = Math.random() * Math.PI * 2;
            const spd = 65 + Math.random() * 240;
            this.spawnParticle(
              pr.x,
              pr.y,
              Math.cos(ka) * spd,
              Math.sin(ka) * spd,
              4.5 + Math.random() * 4,
              0.42 + Math.random() * 0.25,
              k % 2 === 0 ? '#fff2a8' : '#ff7b24',
              'spark'
            );
          }
          warAudio.playHit(true);
          pr.active = false;
          continue;
        }
      } else if (pr.kind === 'naga_serpent') {
        pr.wavePhase = (pr.wavePhase ?? 0) + dt * 15;
        let baseAngle = Math.atan2(pr.vy, pr.vx);
        if (pr.fromPlayer) {
          // Subtle serpent homing toward nearest live guardian
          let bestG: GuardianEntity | null = null;
          let bestD = 260;
          for (const g of this.guardians) {
            if (!g.alive) continue;
            const d = Math.hypot(g.worldX - pr.x, g.worldY - pr.y);
            if (d < bestD) {
              bestD = d;
              bestG = g;
            }
          }
          if (bestG) {
            const desired = Math.atan2(bestG.worldY - pr.y, bestG.worldX - pr.x);
            baseAngle += normalizeAngle(desired - baseAngle) * Math.min(1, dt * 3.8);
          }
        } else {
          // Enemy Nagastra subtly curves toward Abhimanyu
          const desired = Math.atan2(p.y - pr.y, p.x - pr.x);
          baseAngle += normalizeAngle(desired - baseAngle) * Math.min(1, dt * 2.2);
        }
        const waveAngle = baseAngle + Math.sin(pr.wavePhase) * 0.42;
        const spd = pr.fromPlayer ? 445 : 300;
        pr.vx = Math.cos(waveAngle) * spd;
        pr.vy = Math.sin(waveAngle) * spd;
        pr.angle = waveAngle;
        if (Math.random() < dt * 36) {
          this.spawnParticle(
            pr.x,
            pr.y,
            (Math.random() - 0.5) * 32,
            (Math.random() - 0.5) * 32,
            3.5,
            0.24,
            Math.random() < 0.5 ? '#5af089' : '#c4ffd6',
            'spark'
          );
        }
      } else if (pr.kind === 'varuna_wave') {
        // Quench opposing projectiles; Agneya vs Varuna clash creates dramatic steam burst!
        for (const other of this.projectiles) {
          if (!other.active || other.fromPlayer === pr.fromPlayer) continue;
          if (Math.hypot(other.x - pr.x, other.y - pr.y) <= pr.radius + other.radius + 14) {
            const isFireClash = other.kind === 'agneya_main' || other.kind === 'agneya_shard';
            if (other.kind === 'vasavi_spear' || other.kind === 'brahma_orb') continue;
            other.active = false;
            this.spawnParticle(other.x, other.y, 0, -25, isFireClash ? 14 : 8, 0.45, 'rgba(232, 248, 255, 0.9)', 'dust');
            if (isFireClash) {
              this.shockwaves.push({
                x: other.x,
                y: other.y,
                radius: 8,
                maxRadius: 56,
                life: 0.3,
                maxLife: 0.3,
                color: 'rgba(218, 244, 255, 0.88)',
                lineWidth: 3.5,
              });
            }
          }
        }
        if (Math.random() < dt * 28) {
          this.spawnParticle(pr.x, pr.y, (Math.random() - 0.5) * 35, (Math.random() - 0.5) * 35, 3.2, 0.2, '#8ce0ff', 'spark');
        }
      } else if (pr.kind === 'vayu_cyclone') {
        pr.angle += dt * 13;
        pr.radius = Math.min(72, pr.radius + dt * 24);
        // Scatter opposing regular projectiles in swirling wind!
        for (const other of this.projectiles) {
          if (!other.active || other.fromPlayer === pr.fromPlayer) continue;
          if (other.kind === 'vasavi_spear' || other.kind === 'brahma_orb') continue;
          if (Math.hypot(other.x - pr.x, other.y - pr.y) <= pr.radius + 18) {
            other.active = false;
            this.spawnParticle(other.x, other.y, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, 5, 0.3, '#e4f2f4', 'dust');
          }
        }
        if (Math.random() < dt * 42) {
          const wa = Math.random() * Math.PI * 2;
          this.spawnParticle(
            pr.x + Math.cos(wa) * pr.radius * 0.8,
            pr.y + Math.sin(wa) * pr.radius * 0.8,
            -Math.sin(wa) * 90,
            Math.cos(wa) * 90,
            6,
            0.32,
            'rgba(228, 242, 244, 0.85)',
            'dust'
          );
        }
      } else if (pr.kind === 'vasavi_spear') {
        if (Math.random() < dt * 65) {
          this.spawnParticle(
            pr.x,
            pr.y,
            (Math.random() - 0.5) * 60,
            (Math.random() - 0.5) * 60,
            4,
            0.2,
            Math.random() < 0.5 ? '#ffffff' : '#ffe88a',
            'spark'
          );
        }
      }

      // Stylized trail sparks for Agni, Vayu, and Vajra arrows
      if (pr.fromPlayer && pr.kind === 'arrow' && pr.arrowStyle && pr.arrowStyle !== 'suvarna') {
        if (Math.random() < dt * (pr.arrowStyle === 'agni' ? 30 : 18)) {
          this.spawnParticle(
            pr.x - Math.cos(pr.angle) * 8,
            pr.y - Math.sin(pr.angle) * 8,
            (Math.random() - 0.5) * 28,
            (Math.random() - 0.5) * 28,
            pr.arrowStyle === 'agni' ? 3.2 : 2.3,
            0.18,
            pr.arrowStyle === 'agni'
              ? '#ff7d2e'
              : pr.arrowStyle === 'vayu'
                ? '#b3f2ff'
                : '#e5b8ff',
            'spark'
          );
        }
      }

      if (pr.fromPlayer) {
        // Hit guardians
        let hit = false;
        const isFireArrow =
          pr.kind === 'agneya_main' ||
          pr.kind === 'agneya_shard' ||
          pr.arrowStyle === 'agni';
        for (const g of this.guardians) {
          if (!g.alive) continue;
          if (pr.pierce && pr.hitIds?.has(g.id)) continue;
          if (Math.hypot(pr.x - g.worldX, pr.y - g.worldY) <= g.radius + pr.radius + 3) {
            const incomingAngle = Math.atan2(pr.y - g.worldY, pr.x - g.worldX);
            const bypassShield =
              pr.kind === 'vasavi_spear' || pr.kind === 'brahma_orb' || pr.kind === 'vayu_cyclone';
            this.damageGuardian(g, pr.damage, bypassShield, incomingAngle);
            if (pr.pierce) {
              pr.hitIds?.add(g.id);
              continue;
            }
            if (isFireArrow) {
              for (let k = 0; k < 6; k++) {
                const fa = Math.random() * Math.PI * 2;
                const spd = 45 + Math.random() * 95;
                this.spawnParticle(
                  pr.x,
                  pr.y,
                  Math.cos(fa) * spd,
                  Math.sin(fa) * spd,
                  3 + Math.random() * 2.5,
                  0.26,
                  k % 2 === 0 ? '#ffd86b' : '#ff551a',
                  'spark'
                );
              }
            }
            if (pr.kind === 'agneya_main' && !pr.hasSplit) {
              this.splitAgneyaArrow(pr);
            }
            hit = true;
            break;
          }
        }
        if (hit && !pr.pierce) {
          pr.active = false;
          continue;
        }

        // Hit breachable lotus gates (Agneya shards & custom arrow styles apply gateMult)
        for (const gate of this.gates) {
          if (gate.breached || gate.tier <= this.sealedTier) continue;
          const def = TIER_DEFINITIONS[gate.tier - 1];
          const ringA = this.ringAngles[gate.tier - 1];
          const rMid = def.outerRadius - 10;
          const ga = ringA + gate.angleOffset;
          const gx = Math.cos(ga) * rMid;
          const gy = Math.sin(ga) * rMid;
          if (Math.hypot(pr.x - gx, pr.y - gy) <= (pr.pierce ? pr.radius + 26 : 34)) {
            const gateMult =
              pr.kind === 'agneya_shard'
                ? 1.25
                : pr.kind === 'vasavi_spear'
                  ? 1.5
                  : pr.arrowStyle
                    ? ARROW_STYLES[pr.arrowStyle].gateMult
                    : 1.0;
            const gateDmg = Math.round(pr.damage * gateMult);
            this.damageGate(gate, gateDmg, gx, gy);
            if (pr.kind === 'agneya_main' && !pr.hasSplit) {
              this.splitAgneyaArrow(pr);
            }
            if (!pr.pierce) {
              pr.active = false;
              hit = true;
              break;
            }
          }
        }
        if (hit && !pr.pierce) continue;
      } else {
        // Enemy projectile vs Abhimanyu's breakable front shield (ઢાલ) or hull
        const distToPlayer = Math.hypot(pr.x - p.x, pr.y - p.y);
        if (p.shieldActive && !p.shieldBroken && distToPlayer <= PLAYER_RADIUS + pr.radius + 14) {
          const hitAngle = Math.atan2(pr.y - p.y, pr.x - p.x);
          const diff = Math.abs(normalizeAngle(hitAngle - p.aimAngle));
          if (diff <= PLAYER_SHIELD_HALF_ARC) {
            pr.active = false;
            this.blockWithPlayerShield(pr);
            continue;
          }
        }

        if (p.invulnTimer <= 0 && distToPlayer <= PLAYER_RADIUS + pr.radius) {
          pr.active = false;
          this.damagePlayer(pr.damage);
        }
      }
    }
  }

  private blockWithPlayerShield(pr: Projectile): void {
    const p = this.player;
    const shieldDrain =
      pr.kind === 'vasavi_spear'
        ? 44
        : pr.kind === 'brahma_orb'
          ? 36
          : pr.kind === 'chakra' || pr.kind === 'agneya_main'
            ? 24
            : pr.kind === 'spear' || pr.kind === 'naga_serpent'
              ? 18
              : 12;
    p.shieldHp = Math.max(0, p.shieldHp - shieldDrain);
    p.shieldHitFlash = 1;
    p.shieldRegenDelay = 1.05;
    this.score += 10;

    for (let i = 0; i < 6; i++) {
      const a = p.aimAngle + (Math.random() - 0.5) * 1.4;
      const spd = 75 + Math.random() * 115;
      this.spawnParticle(
        p.x + Math.cos(p.aimAngle) * 24,
        p.y + Math.sin(p.aimAngle) * 24,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        3 + Math.random() * 2.5,
        0.26,
        i % 2 === 0 ? '#ffe594' : '#ffffff',
        'spark'
      );
    }

    if (p.shieldHp <= 0) {
      p.shieldBroken = true;
      p.shieldActive = false;
      p.shieldReforgeTimer = PLAYER_SHIELD_REFORGE_SEC;
      this.hitstopTimer = 0.05;
      this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 3 : 11);
      warAudio.playShieldBreak();
      this.showBanner('અભિમન્યુની ઢાલ તૂટી ગઈ! થોડી ક્ષણ બચાવ કરો!', 3.0);

      for (let i = 0; i < 16; i++) {
        const a = p.aimAngle + (Math.random() - 0.5) * 2.0;
        const spd = 80 + Math.random() * 160;
        this.spawnParticle(
          p.x + Math.cos(p.aimAngle) * 20,
          p.y + Math.sin(p.aimAngle) * 20,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          5 + Math.random() * 4,
          0.58 + Math.random() * 0.25,
          i % 2 === 0 ? '#d89b38' : '#7c4c20',
          'debris'
        );
      }
      this.pushHud(true);
    } else {
      warAudio.playShieldBlock(p.shieldHp < p.shieldMaxHp * 0.45);
      this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 0.5 : 2.5);
    }
  }

  private damageGuardian(
    g: GuardianEntity,
    amount: number,
    heavy: boolean,
    incomingAngle?: number
  ): void {
    // Check named hero's breakable front shield (ઢાલ)
    let hpDamage = amount;
    if (g.isHero && !g.shieldBroken && g.shieldMaxHp > 0 && incomingAngle !== undefined) {
      const diff = Math.abs(normalizeAngle(incomingAngle - g.shieldAngle));
      if (diff <= HERO_SHIELD_HALF_ARC) {
        const shieldDmg = heavy ? amount * 2.4 : amount;
        g.shieldHp = Math.max(0, g.shieldHp - shieldDmg);
        g.shieldHitFlash = 1;
        hpDamage = amount * 0.22; // reduced chip damage until shield cracks open!

        if (g.shieldHp <= 0) {
          g.shieldBroken = true;
          this.hitstopTimer = 0.04;
          this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 2 : 7);
          warAudio.playShieldBreak();
          this.showBanner(`${g.nameGu} ની ઢાલ તૂટી ગઈ!`, 2.4);
          for (let i = 0; i < 14; i++) {
            const a = g.shieldAngle + (Math.random() - 0.5) * 1.8;
            const spd = 70 + Math.random() * 140;
            this.spawnParticle(
              g.worldX + Math.cos(g.shieldAngle) * (g.radius + 8),
              g.worldY + Math.sin(g.shieldAngle) * (g.radius + 8),
              Math.cos(a) * spd,
              Math.sin(a) * spd,
              4.5 + Math.random() * 3.5,
              0.55,
              i % 2 === 0 ? '#e8b654' : '#7b431c',
              'debris'
            );
          }
        } else {
          warAudio.playShieldBlock(g.shieldHp < g.shieldMaxHp * 0.45);
        }
      }
    }

    g.hp -= hpDamage;
    g.hitFlash = 1;
    if (hpDamage === amount) {
      warAudio.playHit(heavy || g.isHero);
    }

    for (let i = 0; i < (heavy ? 7 : 4); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 110;
      this.spawnParticle(
        g.worldX,
        g.worldY,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        3 + Math.random() * 3,
        0.28 + Math.random() * 0.2,
        i % 2 === 0 ? '#ffd875' : '#e08943',
        'spark'
      );
    }

    if (g.hp <= 0) {
      g.alive = false;
      this.defeatedCount += 1;
      this.combo += 1;
      this.comboTimer = 3.2;
      const diffCfg = DIFFICULTY_CONFIGS[this.difficulty];
      const lvlCfg = LEVEL_CONFIGS[this.level];
      const basePts = g.tier === 7 ? 2000 : g.isHero ? 350 : 60;
      this.score += Math.round((basePts + Math.min(200, this.combo * 10)) * diffCfg.scoreMult * lvlCfg.scoreMult);

      // Hitstop + camera shake on Maharathi or Duryodhana fall
      if (g.isHero) {
        this.hitstopTimer = g.tier === 7 ? 0.14 : 0.045;
        this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 3 : g.tier === 7 ? 18 : 10);
        this.shockwaves.push({
          x: g.worldX,
          y: g.worldY,
          radius: 12,
          maxRadius: g.tier === 7 ? 260 : 95,
          life: 0.52,
          maxLife: 0.52,
          color: g.tier === 7 ? 'rgba(255, 200, 74, 0.95)' : 'rgba(220, 128, 48, 0.85)',
          lineWidth: g.tier === 7 ? 8 : 5,
        });
        if (g.tier !== 7) {
          this.showBanner(`${g.nameGu} પરાજિત!`, 2.2);
          this.pickups.push({
            x: g.worldX,
            y: g.worldY,
            heal: 34,
            life: 16,
            bobPhase: Math.random() * Math.PI * 2,
          });
        }
      } else if (Math.random() < diffCfg.healDropChance) {
        this.pickups.push({
          x: g.worldX,
          y: g.worldY,
          heal: 16,
          life: 12,
          bobPhase: Math.random() * Math.PI * 2,
        });
      }

      // Petal & dust burst
      for (let i = 0; i < (g.isHero ? 26 : 12); i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * (g.isHero ? 180 : 105);
        this.spawnParticle(
          g.worldX,
          g.worldY,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          4 + Math.random() * 5,
          0.6 + Math.random() * 0.5,
          i % 2 === 0 ? g.tierDef.colorBase : '#f4c76b',
          i % 3 === 0 ? 'petal' : 'debris'
        );
      }

      // Check Victory condition: Duryodhana at Tier 7 Karnika defeated!
      if (g.tier === 7) {
        this.handleVictory();
      } else {
        this.pushHud(true);
      }
    }
  }

  private damageGate(gate: GateEntity, amount: number, gx: number, gy: number): void {
    gate.hp -= amount;
    gate.hitFlash = 1;
    warAudio.playHit(false);

    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawnParticle(
        gx,
        gy,
        Math.cos(a) * 80,
        Math.sin(a) * 80,
        3.5 + Math.random() * 3,
        0.35,
        '#f4d07d',
        'debris'
      );
    }

    if (gate.hp <= 0) {
      gate.breached = true;
      this.score += 120;
      this.hitstopTimer = 0.04;
      this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 2 : 8);
      warAudio.playTierBreach();
      this.showBanner(`સ્તર ${this.toGujaratiNum(gate.tier)} નું દ્વાર તૂટ્યું — અંદર પ્રવેશો!`, 2.4);

      this.shockwaves.push({
        x: gx,
        y: gy,
        radius: 10,
        maxRadius: 85,
        life: 0.4,
        maxLife: 0.4,
        color: 'rgba(244, 198, 92, 0.9)',
        lineWidth: 5,
      });

      const def = TIER_DEFINITIONS[gate.tier - 1];
      for (let i = 0; i < 20; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 155;
        this.spawnParticle(
          gx,
          gy,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          5 + Math.random() * 4,
          0.65 + Math.random() * 0.4,
          i % 2 === 0 ? def.colorBase : '#f5d47a',
          i % 2 === 0 ? 'petal' : 'dust'
        );
      }
    }
  }

  private damagePlayer(amount: number): void {
    const p = this.player;
    p.hp = Math.max(0, p.hp - amount);
    p.hitFlash = 1;
    p.invulnTimer = 0.42;
    this.combo = 0;
    this.shakeMag = Math.max(this.shakeMag, this.reducedMotion ? 2 : 8);
    warAudio.playPlayerHurt();

    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawnParticle(
        p.x,
        p.y,
        Math.cos(a) * 90,
        Math.sin(a) * 90,
        3.5 + Math.random() * 2.5,
        0.32,
        '#d94a38',
        'spark'
      );
    }

    if (p.hp <= 0) {
      this.state = 'GAME_OVER';
      this.keysHeld.clear();
      this.pointerDown = false;
      this.touchFire = false;
      this.saveStats(false);
      warAudio.playDefeat();
      this.pushHud(true);
    }
  }

  private handleVictory(): void {
    this.state = 'VICTORY';
    this.keysHeld.clear();
    this.pointerDown = false;
    this.touchFire = false;
    this.score += Math.round(this.player.hp * 8);
    this.saveStats(true);
    warAudio.playVictory();
    this.showBanner('ચક્રવ્યૂહ ભેદાયો — વિજય!', 5);

    // Grand lotus petal shower across Kurukshetra
    for (let i = 0; i < 95; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 280;
      this.spawnParticle(
        0,
        0,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        5 + Math.random() * 6,
        1.6 + Math.random() * 1.4,
        i % 3 === 0 ? '#f6cf6e' : i % 3 === 1 ? '#e2a3b8' : '#df913a',
        'petal'
      );
    }
    this.pushHud(true);
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.bobPhase += dt * 4.5;
      if (pk.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 34) {
        p.hp = Math.min(p.maxHp, p.hp + pk.heal);
        this.score += 40;
        warAudio.playTierBreach();
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          this.spawnParticle(
            pk.x,
            pk.y,
            Math.cos(a) * 65,
            Math.sin(a) * 65,
            3.5,
            0.45,
            '#6fc27d',
            'spark'
          );
        }
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.rotation += pt.vRot * dt;
      pt.life -= dt;
      if (pt.life <= 0) pt.active = false;
    }
  }

  private updateShockwaves(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = 1 - sw.life / sw.maxLife;
      sw.radius = sw.maxRadius * (1 - Math.pow(1 - t, 3));
    }
  }

  private updateCamera(dt: number): void {
    const p = this.player;
    // Frame both Abhimanyu and the hypnotic rotating core cleanly
    const centerPull = this.currentTier >= 6 ? 0.52 : 0.3;
    const targetX = p.x * (1 - centerPull);
    const targetY = p.y * (1 - centerPull);

    // Zoom smoothly closer as Abhimanyu fights inward through the 7 tiers
    const spanByTier = [960, 900, 810, 720, 640, 560, 480, 415];
    const desiredSpan = spanByTier[Math.min(7, this.currentTier)];
    const targetZoom = this.computeFitZoom(desiredSpan);

    this.camX += (targetX - this.camX) * Math.min(1, dt * 4.5);
    this.camY += (targetY - this.camY) * Math.min(1, dt * 4.5);
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 2.8);
    this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
  }

  private pushHud(force: boolean): void {
    if (!force && this.state === 'TITLE_MENU') return;

    // Show active named Maharathi or Duryodhana health bar when close or inside Karnika
    let activeBoss: HudSnapshot['activeBoss'] = null;
    if (this.state === 'PLAYING') {
      let bestDist = 260;
      for (const g of this.guardians) {
        if (!g.alive || !g.isHero) continue;
        const d = Math.hypot(g.worldX - this.player.x, g.worldY - this.player.y);
        if (g.tier === 7 && Math.hypot(this.player.x, this.player.y) < 220) {
          activeBoss = {
            nameGu: g.nameGu,
            tier: g.tier,
            hp: Math.ceil(g.hp),
            maxHp: g.maxHp,
            shieldHp: Math.ceil(g.shieldHp),
            shieldMaxHp: g.shieldMaxHp,
            shieldBroken: g.shieldBroken,
          };
          break;
        }
        if (d < bestDist) {
          bestDist = d;
          activeBoss = {
            nameGu: g.nameGu,
            tier: g.tier,
            hp: Math.ceil(g.hp),
            maxHp: g.maxHp,
            shieldHp: Math.ceil(g.shieldHp),
            shieldMaxHp: g.shieldMaxHp,
            shieldBroken: g.shieldBroken,
          };
        }
      }
    }

    this.callbacks.onHudUpdate({
      state: this.state,
      difficulty: this.difficulty,
      level: this.level,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      shieldHp: Math.ceil(this.player.shieldHp),
      shieldMaxHp: this.player.shieldMaxHp,
      shieldActive: this.player.shieldActive,
      shieldBroken: this.player.shieldBroken,
      shieldRecoverPct: this.player.shieldBroken
        ? Math.max(0, Math.min(1, 1 - this.player.shieldReforgeTimer / PLAYER_SHIELD_REFORGE_SEC))
        : 1,
      dashCharge: Math.max(0, Math.min(1, 1 - this.player.dashCooldown / DASH_COOLDOWN)),
      agneyaCharges: this.agneyaCharges,
      agneyaMaxCharges: AGNEYA_MAX_CHARGES,
      activeDivyastra: this.activeDivyastra,
      divyastraCharges: { ...this.divyastraCharges },
      enemyDivyastraLeft: DIVYASTRA_PLAYABLE_ORDER.length - this.enemyDivyastraUsed.size,
      arrowStyle: this.arrowStyle,
      score: this.score,
      bestScore: Math.max(this.savedStats.bestScore, this.score),
      currentTier: this.currentTier,
      deepestTier: this.deepestTier,
      defeatedCount: this.defeatedCount,
      totalGuardians: TOTAL_GUARDIANS,
      elapsedSec: Math.floor(this.elapsedSec),
      sealedTier: this.sealedTier,
      shotNumber: this.shotNumber,
      eventBannerGu: this.eventBannerGu,
      activeBoss,
      muted: warAudio.isMuted(),
      combo: this.combo,
    });
  }

  private toGujaratiNum(n: number): string {
    const digits = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];
    return String(n)
      .split('')
      .map((ch) => (ch >= '0' && ch <= '9' ? digits[Number(ch)] : ch))
      .join('');
  }

  // =========================================================================
  // RENDERING — Sunlit Kurukshetra Aerial Chakravyuha
  // =========================================================================
  private render(): void {
    const ctx = this.ctx;
    const theme = LEVEL_CONFIGS[this.level].theme;
    ctx.save();

    // Base themed Kurukshetra ground
    ctx.fillStyle = theme.groundBase;
    ctx.fillRect(0, 0, this.width, this.height);

    // Camera transform with decaying impact shake
    const sx = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag : 0;
    const sy = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag : 0;

    ctx.translate(this.width / 2 + sx, this.height / 2 + sy);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    // Tiled procedural sand grain canvas
    if (this.groundPattern) {
      ctx.fillStyle = this.groundPattern;
      ctx.fillRect(-1400, -1400, 2800, 2800);
    }

    // Subtle battleground radial sunlight & chariot wheel tracks
    this.renderBattlefieldFloor(ctx);

    // Northern Vanguard: Drona & Lakshmana + 10,000 archers banner (outside Tier 1 top)
    this.renderNorthernVanguard(ctx);

    // Render all 7 concentric lotus-wheel rings from outermost (1) to innermost (7)
    for (let i = 0; i < TIER_DEFINITIONS.length; i++) {
      this.renderRing(ctx, TIER_DEFINITIONS[i], this.ringAngles[i]);
    }

    // Breachable gates & sealed crimson locks
    this.renderGates(ctx);

    // Atmospheric torch lanterns (મશાલ) on Sunset (L2) and Moonlight (L3) levels
    if (theme.torchGlow) {
      this.renderTorchLights(ctx);
    }

    // Healing pickups
    this.renderPickups(ctx);

    // Shockwaves
    this.renderShockwaves(ctx);

    // All 72 guardian chariots/soldiers (Duryodhana motionless at center)
    this.renderGuardians(ctx);

    // Player (Abhimanyu) chariot
    this.renderPlayer(ctx);

    // Projectiles (arrows, spears, golden chakras)
    this.renderProjectiles(ctx);

    // Particles (dust plumes, sparks, lotus petals)
    this.renderParticles(ctx);

    // Soft drifting Kurukshetra dust clouds
    this.renderDustClouds(ctx);

    ctx.restore();

    // Themed vignette around viewport edges
    const vig = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      Math.min(this.width, this.height) * 0.34,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    vig.addColorStop(0, 'rgba(255, 240, 198, 0.0)');
    vig.addColorStop(1, theme.vignetteEdge);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private renderTorchLights(ctx: CanvasRenderingContext2D): void {
    const flicker = 0.85 + 0.15 * Math.sin(this.worldTime * 8.5);
    const torches = [
      { r: 535, count: 8 },
      { r: 122, count: 4 },
    ];
    for (const ring of torches) {
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + (ring.count === 4 ? Math.PI / 4 : 0);
        const x = Math.cos(a) * ring.r;
        const y = Math.sin(a) * ring.r;
        const g = ctx.createRadialGradient(x, y, 2, x, y, 56 * flicker);
        g.addColorStop(0, 'rgba(255, 212, 110, 0.52)');
        g.addColorStop(0.5, 'rgba(235, 130, 42, 0.18)');
        g.addColorStop(1, 'rgba(235, 130, 42, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 56 * flicker, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffdfa0';
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private renderBattlefieldFloor(ctx: CanvasRenderingContext2D): void {
    const theme = LEVEL_CONFIGS[this.level].theme;
    // Themed outer halo
    const sun = ctx.createRadialGradient(-160, -220, 60, 0, 0, 920);
    sun.addColorStop(0, theme.sunInner);
    sun.addColorStop(0.65, theme.sunMid);
    sun.addColorStop(1, theme.sunOuter);
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(0, 0, 950, 0, Math.PI * 2);
    ctx.fill();

    // Faint compass / battle formation lines
    ctx.save();
    ctx.strokeStyle = theme.isDark ? 'rgba(218, 188, 128, 0.22)' : 'rgba(110, 74, 42, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 565, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Soft cast shadow under the massive 7-ring formation
    ctx.save();
    ctx.fillStyle = theme.shadowColor;
    ctx.beginPath();
    ctx.arc(10, 14, 520, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderNorthernVanguard(ctx: CanvasRenderingContext2D): void {
    const theme = LEVEL_CONFIGS[this.level].theme;
    // Matching Page 1 Diagram: Drona — Leader of Formation & Lakshmana + 10,000 archers at North
    ctx.save();
    ctx.translate(0, -642);

    // Subtle banner plinth
    ctx.fillStyle = theme.vanguardBg;
    ctx.strokeStyle = theme.vanguardStroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-146, -24, 292, 44, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.vanguardTitle;
    ctx.font = '700 13px "Noto Serif Gujarati", serif';
    ctx.fillText('દ્રોણ — વ્યૂહના નેતા', 0, -9);

    ctx.fillStyle = theme.vanguardSub;
    ctx.font = '500 11px "Noto Sans Gujarati", sans-serif';
    ctx.fillText('લક્ષ્મણ (દુર્યોધનપુત્ર) + ૧૦,૦૦૦ ધનુર્ધરો', 0, 9);

    // Southward entry chevron arrow
    ctx.strokeStyle = theme.isDark ? '#e6c278' : '#6e4726';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.lineTo(0, 44);
    ctx.moveTo(-7, 36);
    ctx.lineTo(0, 44);
    ctx.lineTo(7, 36);
    ctx.stroke();

    ctx.restore();
  }

  private renderRing(ctx: CanvasRenderingContext2D, def: TierDefinition, angle: number): void {
    const isSealed = def.tier <= this.sealedTier;
    const rc = LEVEL_CONFIGS[this.level].theme.ringColors[def.tier - 1];
    ctx.save();
    ctx.rotate(angle);

    // Ring body using active level theme palette
    const grad = ctx.createRadialGradient(
      -def.outerRadius * 0.18,
      -def.outerRadius * 0.18,
      def.innerRadius,
      0,
      0,
      def.outerRadius
    );
    grad.addColorStop(0, rc.shade);
    grad.addColorStop(0.55, rc.base);
    grad.addColorStop(1, rc.shade);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, def.outerRadius, 0, Math.PI * 2);
    if (def.innerRadius > 0) {
      ctx.arc(0, 0, def.innerRadius, 0, Math.PI * 2, true);
    }
    ctx.fill();

    // Lotus petal & filament decorative architecture
    if (def.tier === 1) {
      // Outermost lotus petals (પાંખડી)
      const petals = 18;
      ctx.strokeStyle = rc.stroke;
      ctx.lineWidth = 2;
      for (let i = 0; i < petals; i++) {
        const a0 = (i / petals) * Math.PI * 2;
        const aMid = ((i + 0.5) / petals) * Math.PI * 2;
        const a1 = ((i + 1) / petals) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a0) * def.innerRadius, Math.sin(a0) * def.innerRadius);
        ctx.quadraticCurveTo(
          Math.cos(aMid) * (def.outerRadius + 18),
          Math.sin(aMid) * (def.outerRadius + 18),
          Math.cos(a1) * def.innerRadius,
          Math.sin(a1) * def.innerRadius
        );
        ctx.stroke();

        // Radial shield ridge
        ctx.strokeStyle = LEVEL_CONFIGS[this.level].theme.isDark
          ? 'rgba(220, 190, 130, 0.25)'
          : 'rgba(111, 66, 86, 0.25)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a0) * def.innerRadius, Math.sin(a0) * def.innerRadius);
        ctx.lineTo(Math.cos(a0) * def.outerRadius, Math.sin(a0) * def.outerRadius);
        ctx.stroke();
        ctx.strokeStyle = rc.stroke;
      }
    } else if (def.tier === 2) {
      // Stamen filaments (કેસર)
      const spokes = 30;
      ctx.strokeStyle = 'rgba(70, 80, 112, 0.36)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * def.innerRadius, Math.sin(a) * def.innerRadius);
        ctx.lineTo(Math.cos(a) * def.outerRadius, Math.sin(a) * def.outerRadius);
        ctx.stroke();
      }
    } else if (def.tier === 7) {
      // Radiant motionless Karnika lotus seed-pod at the center!
      const petals = 12;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#e59a38' : '#c97422';
        ctx.beginPath();
        ctx.ellipse(54, 0, 26, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#f2bf5f';
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6f3b0c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      // Concentric battle formation directional chevrons showing spin direction!
      const dir = Math.sign(def.rotSpeed);
      const ticks = def.tier <= 4 ? 12 : 8;
      const rMid = (def.innerRadius + def.outerRadius) * 0.5;
      ctx.strokeStyle = 'rgba(48, 30, 12, 0.25)';
      ctx.lineWidth = 2;
      for (let i = 0; i < ticks; i++) {
        const a = (i / ticks) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(rMid - 6, -dir * 7);
        ctx.lineTo(rMid, dir * 5);
        ctx.lineTo(rMid + 6, -dir * 7);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Ring borders
    ctx.strokeStyle = isSealed ? '#8e2820' : rc.stroke;
    ctx.lineWidth = isSealed ? 4.5 : 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, def.outerRadius, 0, Math.PI * 2);
    ctx.stroke();

    if (def.innerRadius > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, def.innerRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle sealed-gate crimson-bronze chain pattern on rings closed behind player
    if (isSealed && def.innerRadius > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(142, 40, 32, 0.65)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, def.innerRadius + 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private renderGates(ctx: CanvasRenderingContext2D): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 5.2);
    for (const gate of this.gates) {
      const def = TIER_DEFINITIONS[gate.tier - 1];
      const ringA = this.ringAngles[gate.tier - 1];
      const ga = ringA + gate.angleOffset;
      const isSealed = gate.tier <= this.sealedTier;

      ctx.save();
      if (isSealed) {
        // Gate slammed shut! Draw heavy bronze barrier
        ctx.strokeStyle = '#7e231c';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(0, 0, def.innerRadius + 2, ga - gate.halfWidthRad, ga + gate.halfWidthRad);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (gate.breached) {
        // Open dusty breach corridor so player instantly sees where to enter
        ctx.fillStyle = 'rgba(244, 224, 174, 0.68)';
        ctx.beginPath();
        ctx.arc(0, 0, def.outerRadius + 2, ga - gate.halfWidthRad, ga + gate.halfWidthRad);
        ctx.arc(0, 0, def.innerRadius - 2, ga + gate.halfWidthRad, ga - gate.halfWidthRad, true);
        ctx.closePath();
        ctx.fill();

        // Guiding golden inward arrow
        const rMid = (def.innerRadius + def.outerRadius) * 0.5;
        ctx.translate(Math.cos(ga) * rMid, Math.sin(ga) * rMid);
        ctx.rotate(ga + Math.PI);
        ctx.strokeStyle = `rgba(196, 128, 28, ${0.55 + pulse * 0.45})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(10, 0);
        ctx.moveTo(2, -8);
        ctx.lineTo(10, 0);
        ctx.lineTo(2, 8);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // Unbreached lotus gate seam — unmistakably glowing & destructible
      const glowAlpha = gate.hitFlash > 0 ? 1 : 0.48 + pulse * 0.35;
      ctx.strokeStyle =
        gate.hitFlash > 0 ? '#ffffff' : `rgba(255, 224, 122, ${glowAlpha})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, def.outerRadius - 2, ga - gate.halfWidthRad, ga + gate.halfWidthRad);
      ctx.stroke();

      // Pillar caps
      const p1x = Math.cos(ga - gate.halfWidthRad) * def.outerRadius;
      const p1y = Math.sin(ga - gate.halfWidthRad) * def.outerRadius;
      const p2x = Math.cos(ga + gate.halfWidthRad) * def.outerRadius;
      const p2y = Math.sin(ga + gate.halfWidthRad) * def.outerRadius;
      ctx.fillStyle = '#f5cc66';
      ctx.strokeStyle = '#5c3818';
      ctx.lineWidth = 2;
      for (const [px, py] of [
        [p1x, p1y],
        [p2x, p2y],
      ]) {
        ctx.beginPath();
        ctx.arc(px, py, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Gate health bar when damaged
      if (gate.hp < gate.maxHp) {
        const bx = Math.cos(ga) * (def.outerRadius + 16);
        const by = Math.sin(ga) * (def.outerRadius + 16);
        const ratio = Math.max(0, gate.hp / gate.maxHp);
        ctx.fillStyle = 'rgba(42, 24, 12, 0.78)';
        ctx.fillRect(bx - 18, by - 3, 36, 6);
        ctx.fillStyle = '#f2be4f';
        ctx.fillRect(bx - 17, by - 2, 34 * ratio, 4);
      }
      ctx.restore();
    }
  }

  private renderGuardians(ctx: CanvasRenderingContext2D): void {
    for (const g of this.guardians) {
      if (!g.alive) continue;
      ctx.save();
      ctx.translate(g.worldX, g.worldY);

      // Sunlit SE cast shadow
      ctx.fillStyle = 'rgba(46, 28, 12, 0.3)';
      ctx.beginPath();
      ctx.ellipse(4, 6, g.radius * 0.95, g.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Telegraph windup ring before shooting
      if (g.windupTimer > 0) {
        const wt = 1 - g.windupTimer / (g.isHero ? 0.36 : 0.28);
        ctx.strokeStyle = `rgba(220, 60, 42, ${0.4 + wt * 0.6})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius + 4 + (1 - wt) * 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (g.tier === 7) {
        // Motionless Duryodhana on Golden Sovereign Chariot in Karnika!
        const aura = 0.5 + 0.5 * Math.sin(this.worldTime * 3.2);
        ctx.strokeStyle = `rgba(255, 224, 118, ${0.35 + aura * 0.3})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius + 11, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = g.hitFlash > 0 ? '#ffffff' : '#6e1e18';
        ctx.strokeStyle = '#ffd566';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-20, -20, 40, 40, 8);
        ctx.fill();
        ctx.stroke();

        // Golden umbrella / crown
        ctx.fillStyle = '#ffd364';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6e3a0a';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Duryodhana's breakable royal shield arc
        if (!g.shieldBroken && g.shieldMaxHp > 0) {
          this.renderShieldArc(
            ctx,
            g.shieldAngle,
            g.radius + 9,
            HERO_SHIELD_HALF_ARC,
            g.shieldHp / g.shieldMaxHp,
            g.shieldHitFlash,
            '#f2be54'
          );
        }

        // Motionless nameplate adapted for level contrast
        ctx.fillStyle = LEVEL_CONFIGS[this.level].theme.nameplateColor;
        ctx.font = '700 13px "Noto Serif Gujarati", serif';
        ctx.textAlign = 'center';
        ctx.fillText('દુર્યોધન', 0, -35);
        ctx.restore();
        continue;
      }

      // Face outward/player
      const facing =
        Math.atan2(this.player.y - g.worldY, this.player.x - g.worldX) ||
        Math.atan2(g.worldY, g.worldX);

      if (g.isHero) {
        // Ornate Maharathi war chariot
        ctx.save();
        ctx.rotate(facing);
        ctx.fillStyle = g.hitFlash > 0 ? '#ffffff' : '#8a2b20';
        ctx.strokeStyle = g.role === 'gatekeeper' ? '#ffe078' : '#e6b858';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Weapon tip
        ctx.strokeStyle = '#ffd978';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(g.radius - 4, 0);
        ctx.lineTo(g.radius + 9, 0);
        ctx.stroke();
        ctx.restore();

        // Named Maharathi breakable bronze shield arc facing Abhimanyu
        if (!g.shieldBroken && g.shieldMaxHp > 0) {
          this.renderShieldArc(
            ctx,
            g.shieldAngle,
            g.radius + 7,
            HERO_SHIELD_HALF_ARC,
            g.shieldHp / g.shieldMaxHp,
            g.shieldHitFlash,
            '#d9a14a'
          );
        }

        // Crisp Gujarati hero nameplate directly in world
        ctx.fillStyle = '#fff9ec';
        ctx.strokeStyle = 'rgba(42, 24, 10, 0.85)';
        ctx.lineWidth = 3;
        ctx.font = '700 11.5px "Noto Sans Gujarati", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText(g.nameGu, 0, -g.radius - 9);
        ctx.fillText(g.nameGu, 0, -g.radius - 9);
      } else if (g.triCluster) {
        // Dhritarashtra's 30 sons represented as 3-soldier shield clusters on Tier 4
        for (let k = 0; k < 3; k++) {
          const ka = (k * Math.PI * 2) / 3 + this.worldTime * 0.4;
          const ox = Math.cos(ka) * 7;
          const oy = Math.sin(ka) * 7;
          ctx.fillStyle = g.hitFlash > 0 ? '#ffffff' : '#425525';
          ctx.strokeStyle = '#e5cf8e';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(ox, oy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // Rotating soldier / royal chariot
        ctx.save();
        ctx.rotate(facing);
        ctx.fillStyle = g.hitFlash > 0 ? '#ffffff' : LEVEL_CONFIGS[this.level].theme.ringColors[g.tier - 1].accent;
        ctx.strokeStyle = '#f2e0b4';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Spear / bow notch
        ctx.strokeStyle = '#f6dfa4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(g.radius + 6, 0);
        ctx.stroke();
        ctx.restore();
      }

      // Small health bar when damaged
      if (g.hp < g.maxHp) {
        const w = g.isHero ? 34 : 20;
        const ratio = Math.max(0, g.hp / g.maxHp);
        ctx.fillStyle = 'rgba(30, 16, 8, 0.78)';
        ctx.fillRect(-w / 2, g.radius + 5, w, 4.5);
        ctx.fillStyle = g.isHero ? '#f3b644' : '#e0634e';
        ctx.fillRect(-w / 2 + 1, g.radius + 6, (w - 2) * ratio, 2.5);
      }

      ctx.restore();
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Subtle sunlit golden ring under Abhimanyu for instant focal readability
    ctx.strokeStyle =
      p.dashTimer > 0
        ? 'rgba(255, 224, 118, 0.95)'
        : 'rgba(255, 212, 108, 0.52)';
    ctx.lineWidth = p.dashTimer > 0 ? 4 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_RADIUS + 8, 0, Math.PI * 2);
    ctx.stroke();

    // SE Ground shadow
    ctx.fillStyle = 'rgba(42, 24, 10, 0.34)';
    ctx.beginPath();
    ctx.ellipse(5, 7, 19, 13, p.heading, 0, Math.PI * 2);
    ctx.fill();

    // Chariot body + paired white steeds aligned to heading
    ctx.save();
    ctx.rotate(p.heading);

    // Two paired white war horses with subtle galloping bob
    const gallop = Math.sin(p.stridePhase * 2) * 2.4;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#faf3e4';
      ctx.strokeStyle = '#6c4926';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(17 + gallop * side * 0.4, side * 7, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Chariot wheels
    ctx.fillStyle = '#5c3416';
    ctx.fillRect(-10, -14, 10, 3.5);
    ctx.fillRect(-10, 10.5, 10, 3.5);

    // Golden-bronze chariot hull
    ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : '#d6822a';
    ctx.strokeStyle = '#ffe292';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-13, -11, 22, 22, 6);
    ctx.fill();
    ctx.stroke();

    // Fluttering saffron pennant (ધ્વજ)
    const flutter = Math.sin(this.worldTime * 11) * 2.5;
    ctx.fillStyle = '#e0531f';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-24, -4 + flutter);
    ctx.lineTo(-21, 0 + flutter * 0.6);
    ctx.lineTo(-25, 4 + flutter);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Abhimanyu's bow & arrow aimed at cursor
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.strokeStyle = '#ffe59c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(8, 0, 13, -0.95, 0.95);
    ctx.stroke();

    // Drawn arrow tip tinted to match player's customized arrow style
    const activeArrow = ARROW_STYLES[this.arrowStyle];
    const pullX = 10 - p.bowPull * 6;
    ctx.strokeStyle = activeArrow.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pullX, 0);
    ctx.lineTo(pullX + 18, 0);
    ctx.stroke();
    ctx.fillStyle = activeArrow.tipColor;
    ctx.beginPath();
    ctx.moveTo(pullX + 21, 0);
    ctx.lineTo(pullX + 15, -3);
    ctx.lineTo(pullX + 15, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Abhimanyu's breakable bronze-gold shield (ઢાલ) when raised
    if (p.shieldActive && !p.shieldBroken) {
      this.renderShieldArc(
        ctx,
        p.aimAngle,
        PLAYER_RADIUS + 11,
        PLAYER_SHIELD_HALF_ARC,
        p.shieldHp / p.shieldMaxHp,
        p.shieldHitFlash,
        '#f2c464'
      );
    } else if (p.shieldBroken) {
      // Subtle reforging progress ring while shield rebuilds
      const pct = Math.max(0, Math.min(1, 1 - p.shieldReforgeTimer / PLAYER_SHIELD_REFORGE_SEC));
      ctx.strokeStyle = 'rgba(180, 68, 48, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER_RADIUS + 13, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  private renderShieldArc(
    ctx: CanvasRenderingContext2D,
    centerAngle: number,
    radius: number,
    halfArc: number,
    ratio: number,
    hitFlash: number,
    baseColor: string
  ): void {
    ctx.save();
    ctx.rotate(centerAngle);
    const col =
      hitFlash > 0
        ? '#ffffff'
        : ratio > 0.6
          ? baseColor
          : ratio > 0.3
            ? '#e08b36'
            : '#c43e2d';

    // Outer metallic shield band
    ctx.strokeStyle = '#3b200a';
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, radius, -halfArc, halfArc);
    ctx.stroke();

    ctx.strokeStyle = col;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -halfArc, halfArc);
    ctx.stroke();

    // Visible crack notches as shield takes repeated blows
    if (ratio < 0.65) {
      ctx.strokeStyle = '#291206';
      ctx.lineWidth = 1.8;
      const cracks = ratio < 0.32 ? [-0.5, 0, 0.45] : [-0.25, 0.3];
      for (const ca of cracks) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(ca) * (radius - 5), Math.sin(ca) * (radius - 5));
        ctx.lineTo(Math.cos(ca + 0.06) * radius, Math.sin(ca + 0.06) * radius);
        ctx.lineTo(Math.cos(ca - 0.04) * (radius + 5), Math.sin(ca - 0.04) * (radius + 5));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const pr of this.projectiles) {
      if (!pr.active) continue;
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.angle);

      if (pr.kind === 'chakra') {
        ctx.fillStyle = '#ff9c38';
        ctx.strokeStyle = '#fff2b0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (pr.kind === 'agneya_main' || pr.kind === 'agneya_shard') {
        const isMain = pr.kind === 'agneya_main';
        const len = isMain ? 28 : 20;

        // Soft glowing fire aura
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, isMain ? 22 : 14);
        glow.addColorStop(0, 'rgba(255, 232, 128, 0.92)');
        glow.addColorStop(0.45, 'rgba(255, 110, 24, 0.58)');
        glow.addColorStop(1, 'rgba(255, 58, 12, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, isMain ? 22 : 14, 0, Math.PI * 2);
        ctx.fill();

        // Blazing flame tail
        ctx.fillStyle = '#ff4f14';
        ctx.beginPath();
        ctx.moveTo(-len * 0.45, -4);
        ctx.lineTo(-len * (isMain ? 1.15 : 0.95), 0);
        ctx.lineTo(-len * 0.45, 4);
        ctx.closePath();
        ctx.fill();

        // Fiery shaft
        ctx.strokeStyle = '#3d1006';
        ctx.lineWidth = isMain ? 5.6 : 4.2;
        ctx.beginPath();
        ctx.moveTo(-len * 0.65, 0);
        ctx.lineTo(len * 0.5, 0);
        ctx.stroke();

        ctx.strokeStyle = isMain ? '#ffb838' : pr.color;
        ctx.lineWidth = isMain ? 3.2 : 2.5;
        ctx.beginPath();
        ctx.moveTo(-len * 0.65, 0);
        ctx.lineTo(len * 0.5, 0);
        ctx.stroke();

        // Radiant diamond flame head
        ctx.fillStyle = '#fff8c7';
        ctx.beginPath();
        ctx.moveTo(len * 0.85, 0);
        ctx.lineTo(len * 0.28, isMain ? -5.5 : -4);
        ctx.lineTo(len * 0.14, 0);
        ctx.lineTo(len * 0.28, isMain ? 5.5 : 4);
        ctx.closePath();
        ctx.fill();
      } else if (pr.kind === 'brahma_orb') {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, pr.radius + 14);
        g.addColorStop(0, 'rgba(255, 252, 210, 0.98)');
        g.addColorStop(0.5, 'rgba(255, 200, 56, 0.72)');
        g.addColorStop(1, 'rgba(255, 110, 18, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius + 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff5b0';
        ctx.lineWidth = 3;
        for (let k = 0; k < 8; k++) {
          const ka = (k * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ka) * 8, Math.sin(ka) * 8);
          ctx.lineTo(Math.cos(ka) * (pr.radius + 6), Math.sin(ka) * (pr.radius + 6));
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 0.78, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pr.kind === 'vasavi_spear') {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        g.addColorStop(0.5, 'rgba(186, 224, 255, 0.6)');
        g.addColorStop(1, 'rgba(100, 160, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff4a8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-34, 0);
        ctx.lineTo(24, 0);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(38, 0);
        ctx.lineTo(14, -8);
        ctx.lineTo(10, 0);
        ctx.lineTo(14, 8);
        ctx.closePath();
        ctx.fill();
      } else if (pr.kind === 'naga_serpent') {
        ctx.strokeStyle = '#185432';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.quadraticCurveTo(-8, -7, 4, 0);
        ctx.quadraticCurveTo(12, 5, 16, 0);
        ctx.stroke();
        ctx.strokeStyle = '#5ef28f';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#d4ffe0';
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(12, -5.5);
        ctx.lineTo(12, 5.5);
        ctx.closePath();
        ctx.fill();
      } else if (pr.kind === 'varuna_wave') {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius + 4);
        g.addColorStop(0, 'rgba(218, 246, 255, 0.92)');
        g.addColorStop(0.55, 'rgba(72, 188, 255, 0.65)');
        g.addColorStop(1, 'rgba(24, 120, 204, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cceeff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-4, 0, pr.radius * 0.72, -1.05, 1.05);
        ctx.stroke();
      } else if (pr.kind === 'vayu_cyclone') {
        ctx.strokeStyle = 'rgba(232, 246, 248, 0.82)';
        ctx.lineWidth = 3.2;
        for (let s = 0; s < 3; s++) {
          const sa = (s * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 0.45 + s * 8, sa, sa + 1.65);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(205, 232, 238, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 0.9, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'narayana_arrow') {
        ctx.fillStyle = 'rgba(255, 224, 110, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd259';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(8, -4);
        ctx.lineTo(8, 4);
        ctx.closePath();
        ctx.fill();
      } else {
        // Crisp arrow / spear shaft styled by player customization
        const style = pr.fromPlayer && pr.arrowStyle ? ARROW_STYLES[pr.arrowStyle] : null;
        const len = pr.fromPlayer
          ? style?.id === 'vayu'
            ? 23
            : style?.id === 'vajra'
              ? 21
              : 18
          : 14;

        if (style && style.id !== 'suvarna') {
          ctx.fillStyle = style.glowColor;
          ctx.beginPath();
          ctx.ellipse(0, 0, len * 0.65, style.id === 'agni' ? 6.5 : 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (style?.id === 'agni') {
          ctx.fillStyle = '#ff4d14';
          ctx.beginPath();
          ctx.moveTo(-len * 0.45, -3.5);
          ctx.lineTo(-len * 0.98, 0);
          ctx.lineTo(-len * 0.45, 3.5);
          ctx.closePath();
          ctx.fill();
        } else if (style?.id === 'vayu') {
          ctx.strokeStyle = 'rgba(180, 244, 255, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-len * 0.9, -2.5);
          ctx.lineTo(-len * 0.2, -2.5);
          ctx.moveTo(-len * 0.9, 2.5);
          ctx.lineTo(-len * 0.2, 2.5);
          ctx.stroke();
        }

        ctx.strokeStyle = pr.fromPlayer ? '#2b190b' : '#57130d';
        ctx.lineWidth = style?.id === 'vajra' ? 4.4 : 3.8;
        ctx.beginPath();
        ctx.moveTo(-len * 0.65, 0);
        ctx.lineTo(len * 0.5, 0);
        ctx.stroke();

        ctx.strokeStyle = pr.color;
        ctx.lineWidth = style?.id === 'vajra' ? 2.6 : 2.2;
        ctx.beginPath();
        ctx.moveTo(-len * 0.65, 0);
        ctx.lineTo(len * 0.5, 0);
        ctx.stroke();

        // Bright tip
        ctx.fillStyle = style ? style.tipColor : pr.fromPlayer ? '#fff6ce' : '#ffcf9e';
        ctx.beginPath();
        if (style?.id === 'vajra') {
          ctx.moveTo(len * 0.85, 0);
          ctx.lineTo(len * 0.26, -5);
          ctx.lineTo(len * 0.14, 0);
          ctx.lineTo(len * 0.26, 5);
        } else {
          ctx.moveTo(len * 0.72, 0);
          ctx.lineTo(len * 0.25, -3.5);
          ctx.lineTo(len * 0.25, 3.5);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderPickups(ctx: CanvasRenderingContext2D): void {
    for (const pk of this.pickups) {
      const bob = Math.sin(pk.bobPhase) * 3;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);

      ctx.fillStyle = 'rgba(110, 198, 124, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4e9e5b';
      ctx.strokeStyle = '#f5f0d8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Simple cross symbol
      ctx.strokeStyle = '#f8fff8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, 0);
      ctx.moveTo(0, -4);
      ctx.lineTo(0, 4);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderShockwaves(ctx: CanvasRenderingContext2D): void {
    for (const sw of this.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth * alpha + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = pt.kind === 'dust' ? alpha * 0.55 : alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      ctx.fillStyle = pt.color;

      if (pt.kind === 'petal') {
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 1.2, pt.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'debris') {
        ctx.fillRect(-pt.size * 0.5, -pt.size * 0.5, pt.size, pt.size);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderDustClouds(ctx: CanvasRenderingContext2D): void {
    const dustRgb = LEVEL_CONFIGS[this.level].theme.dustColor;
    for (const c of this.dustClouds) {
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
      g.addColorStop(0, `rgba(${dustRgb}, ${c.alpha})`);
      g.addColorStop(1, `rgba(${dustRgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
