import { useState } from 'react';
import {
  BookOpen,
  Droplets,
  Flame,
  Pause,
  Shield,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  ARROW_STYLE_ORDER,
  ARROW_STYLES,
  ArrowStyleId,
  DIFFICULTY_CONFIGS,
  DIVYASTRA_CONFIGS,
  DIVYASTRA_PLAYABLE_ORDER,
  DivyastraId,
  HudSnapshot,
  LEVEL_CONFIGS,
  SHOT_SEQUENCE,
  TIER_DEFINITIONS,
} from '../game/types';
import { formatGuTime, toGuNum } from '../game/format';

interface GameHudProps {
  hud: HudSnapshot;
  onPause: () => void;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchFire: (firing: boolean) => void;
  onTouchDash: () => void;
  onTouchShield: (active: boolean) => void;
  onTouchAgneya: () => void;
  onSelectArrowStyle: (style: ArrowStyleId) => void;
  onSelectDivyastra: (id: DivyastraId) => void;
}

function DivyastraIcon({ id, className }: { id: DivyastraId; className?: string }) {
  if (id === 'agneyastra') return <Flame className={className} aria-hidden="true" />;
  if (id === 'brahmastra') return <Sun className={className} aria-hidden="true" />;
  if (id === 'narayanastra') return <Sparkles className={className} aria-hidden="true" />;
  if (id === 'vasavi') return <Zap className={className} aria-hidden="true" />;
  if (id === 'varunastra') return <Droplets className={className} aria-hidden="true" />;
  if (id === 'vayavyastra') return <Wind className={className} aria-hidden="true" />;
  return <Sparkles className={className} aria-hidden="true" />;
}

export function GameHud({
  hud,
  onPause,
  onToggleMute,
  onOpenGuide,
  onTouchMove,
  onTouchFire,
  onTouchDash,
  onTouchShield,
  onTouchAgneya,
  onSelectArrowStyle,
  onSelectDivyastra,
}: GameHudProps) {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDraggingPad, setIsDraggingPad] = useState(false);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const shieldPct = hud.shieldBroken
    ? Math.round(hud.shieldRecoverPct * 100)
    : Math.max(0, Math.min(100, (hud.shieldHp / hud.shieldMaxHp) * 100));
  const tierDef = hud.currentTier >= 1 ? TIER_DEFINITIONS[hud.currentTier - 1] : null;
  const activeShot = SHOT_SEQUENCE[Math.max(0, Math.min(5, hud.shotNumber - 1))];
  const lvlCfg = LEVEL_CONFIGS[hud.level];
  const diffCfg = DIFFICULTY_CONFIGS[hud.difficulty];
  const activeAstra = DIVYASTRA_CONFIGS[hud.activeDivyastra];
  const activeCharges = hud.divyastraCharges[hud.activeDivyastra] ?? 0;

  const updateJoystick = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;
    let dx = (e.clientX - cx) / maxR;
    let dy = (e.clientY - cy) / maxR;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    setKnobOffset({ x: dx * maxR, y: dy * maxR });
    onTouchMove(dx, dy);
  };

  const resetJoystick = () => {
    setIsDraggingPad(false);
    setKnobOffset({ x: 0, y: 0 });
    onTouchMove(0, 0);
  };

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-5">
      {/* Top perimeter HUD row — all power bars, tier/boss info & utility buttons */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-left: Abhimanyu vitality, breakable shield, dash, active divyastra & stats */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-[#6e4a2a]/32 bg-[#f8f0e0]/92 px-3 py-2 shadow-sm sm:px-3.5 sm:py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3a2412] tabular-nums">
            <span>અભિમન્યુ</span>
            <span aria-hidden="true" className="text-[#8a6845]">·</span>
            <span>શક્તિ {toGuNum(hud.hp)}/{toGuNum(hud.maxHp)}</span>
          </div>

          <div className="h-2.5 w-36 overflow-hidden rounded-full bg-[#3a2412]/16 sm:w-44">
            <div
              className={`h-full transition-[width,background-color] duration-150 ${
                hpPct > 45 ? 'bg-[#3f8749]' : hpPct > 22 ? 'bg-[#c97e1c]' : 'bg-[#a82e24]'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>

          {/* Breakable Shield (ઢાલ) durability */}
          <div className="flex items-center gap-2 text-[11px] font-medium text-[#5c4028] tabular-nums">
            <Shield
              className={`h-3.5 w-3.5 shrink-0 ${
                hud.shieldBroken
                  ? 'text-[#a82e24]'
                  : hud.shieldActive
                    ? 'text-[#c97e1c]'
                    : 'text-[#8c6434]'
              }`}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">{hud.shieldBroken ? 'ઢાલ તૂટી' : 'ઢાલ'}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#3a2412]/14">
              <div
                className={`h-full transition-[width,background-color] duration-100 ${
                  hud.shieldBroken
                    ? 'bg-[#a82e24]/65'
                    : shieldPct > 55
                      ? 'bg-[#c99124]'
                      : shieldPct > 28
                        ? 'bg-[#d97724]'
                        : 'bg-[#a82e24]'
                }`}
                style={{ width: `${shieldPct}%` }}
              />
            </div>
            <span className="text-[10px] text-[#6a4b2c]">
              {hud.shieldBroken ? `${toGuNum(shieldPct)}%` : toGuNum(hud.shieldHp)}
            </span>
          </div>

          {/* Dash recharge indicator */}
          <div className="flex items-center gap-2 text-[11px] font-medium text-[#5c4028]">
            <Zap className="h-3.5 w-3.5 shrink-0 text-[#a85e16]" aria-hidden="true" />
            <span className="whitespace-nowrap">રથ-પ્રહાર</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#3a2412]/14">
              <div
                className="h-full bg-[#c97b1c] transition-[width] duration-100"
                style={{ width: `${Math.round(hud.dashCharge * 100)}%` }}
              />
            </div>
          </div>

          {/* Active Divyastra charges */}
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5a2f14] tabular-nums">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <DivyastraIcon id={hud.activeDivyastra} className="h-3.5 w-3.5 shrink-0" />
              {activeAstra.nameGu}
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: activeAstra.maxCharges }).map((_, i) => (
                <span
                  key={i}
                  className="h-2 w-2 rounded-full border border-[#5a2f14]/40 transition-colors"
                  style={{
                    backgroundColor:
                      i < activeCharges ? activeAstra.color : 'rgba(58, 36, 18, 0.14)',
                  }}
                />
              ))}
              <span className="ml-0.5 text-[10px]">
                {toGuNum(activeCharges)}/{toGuNum(activeAstra.maxCharges)}
              </span>
            </div>
          </div>

          {/* Quiet unboxed metadata line */}
          <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#583c24] tabular-nums sm:gap-x-2">
            <span className="font-semibold text-[#7a3f12]">{lvlCfg.labelGu}</span>
            <span aria-hidden="true">·</span>
            <span>{diffCfg.labelGu}</span>
            <span aria-hidden="true">·</span>
            <span>સ્તર {toGuNum(hud.currentTier)}/૭</span>
            <span aria-hidden="true">·</span>
            <span>પરાજિત {toGuNum(hud.defeatedCount)}/{toGuNum(hud.totalGuardians)}</span>
            <span aria-hidden="true">·</span>
            <span>ગુણ {toGuNum(hud.score)}</span>
            <span aria-hidden="true">·</span>
            <span>કૌરવ અસ્ત્ર {toGuNum(hud.enemyDivyastraLeft)}/૭</span>
            <span aria-hidden="true">·</span>
            <span>{formatGuTime(hud.elapsedSec)}</span>
          </div>
        </div>

        {/* Top-center: Active tier readout + Active Maharathi / Duryodhana power/health bar */}
        <div className="hidden flex-col items-center gap-2 text-center md:flex">
          <div className="rounded-lg border border-[#6e4a2a]/28 bg-[#f8f0e0]/90 px-3.5 py-1.5 text-xs text-[#3b2412] shadow-sm whitespace-nowrap">
            <span className="font-semibold">
              {tierDef ? tierDef.labelGu : 'બાહ્ય પ્રવેશ · દ્રોણ અગ્રભાગ'}
            </span>
            <span aria-hidden="true" className="mx-2 text-[#8a6845]">·</span>
            <span className="text-[#614228]">
              દૃશ્ય {toGuNum(activeShot.number)}/૬: {activeShot.titleGu}
            </span>
          </div>

          {hud.activeBoss && (
            <div className="w-72 rounded-lg border border-[#6e3818]/45 bg-[#2e1a0e]/90 px-3.5 py-2 text-[#fdf1d8] shadow-md">
              <div className="mb-1 flex items-center justify-between text-xs font-bold tabular-nums">
                <span>
                  {hud.activeBoss.nameGu}
                  {hud.activeBoss.tier === 7 ? ' · કર્ણિકા (સ્થિર)' : ''}
                </span>
                <span className="text-[#f5c767]">
                  {toGuNum(hud.activeBoss.hp)}/{toGuNum(hud.activeBoss.maxHp)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className={`h-full transition-[width] duration-120 ${
                    hud.activeBoss.tier === 7 ? 'bg-[#e89d35]' : 'bg-[#c94a32]'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100)
                    )}%`,
                  }}
                />
              </div>
              {hud.activeBoss.shieldMaxHp > 0 && (
                <div className="mt-1 flex items-center gap-2 text-[10px] text-[#f5dda8] tabular-nums">
                  <span>{hud.activeBoss.shieldBroken ? 'ઢાલ તૂટી ગઈ' : 'ઢાલ'}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className={`h-full transition-[width] duration-120 ${
                        hud.activeBoss.shieldBroken ? 'bg-transparent' : 'bg-[#f2be54]'
                      }`}
                      style={{
                        width: hud.activeBoss.shieldBroken
                          ? '0%'
                          : `${Math.max(
                              0,
                              Math.min(
                                100,
                                (hud.activeBoss.shieldHp / hud.activeBoss.shieldMaxHp) * 100
                              )
                            )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-right: Utility buttons only */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenGuide}
            aria-label="દ્રોણ પર્વ અને દિવ્યાસ્ત્ર માર્ગદર્શિકા"
            className="pointer-events-auto inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-[#6e4a2a]/32 bg-[#f8f0e0]/92 text-[#2b1c12] shadow-sm transition-colors hover:bg-[#fff8ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b85d19]"
          >
            <BookOpen className="h-4 w-4 text-[#7c3f14]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'અવાજ ચાલુ કરો' : 'અવાજ બંધ કરો'}
            className="pointer-events-auto inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-[#6e4a2a]/32 bg-[#f8f0e0]/92 text-[#2b1c12] shadow-sm transition-colors hover:bg-[#fff8ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b85d19]"
          >
            {hud.muted ? (
              <VolumeX className="h-4 w-4 text-[#7c3f14]" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#7c3f14]" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="વિરામ"
            className="pointer-events-auto inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-[#6e4a2a]/32 bg-[#f8f0e0]/92 text-[#2b1c12] shadow-sm transition-colors hover:bg-[#fff8ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b85d19]"
          >
            <Pause className="h-4 w-4 text-[#7c3f14]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Compact mobile boss health/shield bar at top when on narrow screens */}
      {hud.activeBoss && (
        <div className="mx-auto mt-2 w-64 rounded-lg border border-[#6e3818]/45 bg-[#2e1a0e]/90 px-3 py-1.5 text-[#fdf1d8] shadow-md md:hidden">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold tabular-nums">
            <span>{hud.activeBoss.nameGu}</span>
            <span className="text-[#f5c767]">
              {toGuNum(hud.activeBoss.hp)}/{toGuNum(hud.activeBoss.maxHp)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className={`h-full transition-[width] duration-120 ${
                hud.activeBoss.tier === 7 ? 'bg-[#e89d35]' : 'bg-[#c94a32]'
              }`}
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100)
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Transient top-center event banner */}
      {hud.eventBannerGu && (
        <div
          key={hud.eventBannerGu}
          className="banner-toast absolute left-1/2 top-36 z-10 rounded-lg border border-[#6e3f18]/45 bg-[#2b1a0f]/92 px-4 py-2 text-center text-xs font-semibold text-[#ffeac0] shadow-md sm:top-28 sm:text-sm"
        >
          {hud.eventBannerGu}
        </div>
      )}

      {/* Bottom area: Round joystick (left), Divyastra + Arrow customization (center), 2x2 action grid (right) */}
      <div className="mt-auto flex items-end justify-between gap-3">
        {/* Round shape warrior move joystick control at bottom-left */}
        <div className="pointer-events-auto flex flex-col items-center gap-1">
          <div
            role="application"
            aria-label="યોદ્ધા ચલાવવાનું ગોળ નિયંત્રણ"
            className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-[#6e4a2a]/60 bg-[#f8f0e0]/78 shadow-[0_8px_24px_rgba(32,18,8,0.34)] sm:h-28 sm:w-28 cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setIsDraggingPad(true);
              updateJoystick(e);
            }}
            onPointerMove={(e) => {
              if (isDraggingPad || e.buttons > 0) {
                updateJoystick(e);
              }
            }}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
          >
            <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-[#6e4a2a]/32" />
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 h-full w-full text-[#6e421d]/75"
              aria-hidden="true"
            >
              <polygon points="50,7 45,15 55,15" fill="currentColor" />
              <polygon points="50,93 45,85 55,85" fill="currentColor" />
              <polygon points="7,50 15,45 15,55" fill="currentColor" />
              <polygon points="93,50 85,45 85,55" fill="currentColor" />
            </svg>
            <span
              className={`pointer-events-none h-10 w-10 rounded-full border-2 border-[#ffe299] shadow-md transition-transform ${
                isDraggingPad ? 'duration-0 bg-[#b35116]' : 'duration-150 bg-[#8c4316]/92'
              }`}
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
            />
          </div>
          <span className="rounded-md bg-[#f8f0e0]/86 px-2 py-0.5 text-[10px] font-semibold text-[#3b2412] shadow-sm">
            ચલન
          </span>
        </div>

        {/* Center-bottom zone (desktop): Sealed-gate hint + Divyastra selector + Arrow customization */}
        <div className="hidden flex-col items-center gap-1.5 pb-1 md:flex">
          {hud.sealedTier > 0 && (
            <p className="rounded-md border border-[#8e2820]/30 bg-[#f8f0e0]/90 px-3 py-1 text-[11px] font-semibold text-[#6e1e16] shadow-sm">
              સ્તર {toGuNum(hud.sealedTier)} સુધીના દ્વાર પાછળ બંધ · આગળ કેન્દ્ર તરફ વધો
            </p>
          )}

          {/* Divyastra selector row */}
          <div
            role="group"
            aria-label="દિવ્યાસ્ત્ર પસંદગી"
            className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-xl border border-[#6e4a2a]/38 bg-[#2e1a0e]/88 p-1 shadow-[0_6px_18px_rgba(24,12,4,0.34)]"
          >
            <span className="px-1.5 text-[10px] font-bold text-[#f5d590] whitespace-nowrap">
              અસ્ત્ર:
            </span>
            {DIVYASTRA_PLAYABLE_ORDER.map((id) => {
              const cfg = DIVYASTRA_CONFIGS[id];
              const left = hud.divyastraCharges[id] ?? 0;
              const active = hud.activeDivyastra === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectDivyastra(id)}
                  aria-pressed={active}
                  title={`${cfg.nameGu} — ${cfg.effectGu}`}
                  className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'bg-[#f8e7be] text-[#2b1608] shadow-sm'
                      : left > 0
                        ? 'text-[#f8ead0] hover:bg-white/12'
                        : 'text-[#a8907e] opacity-60 hover:bg-white/8'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full border border-black/30 shrink-0"
                    style={{ backgroundColor: cfg.color }}
                    aria-hidden="true"
                  />
                  {cfg.shortLabelGu}
                  <span className="opacity-80">{toGuNum(left)}</span>
                </button>
              );
            })}
          </div>

          {/* Arrow customization row */}
          <div
            role="group"
            aria-label="તીર પસંદગી"
            className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#6e4a2a]/38 bg-[#f8f0e0]/90 p-1 shadow-[0_6px_18px_rgba(32,16,6,0.28)]"
          >
            <span className="px-1.5 text-[10px] font-bold text-[#5c3c20] whitespace-nowrap">
              તીર:
            </span>
            {ARROW_STYLE_ORDER.map((id) => {
              const cfg = ARROW_STYLES[id];
              const active = hud.arrowStyle === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectArrowStyle(id)}
                  aria-pressed={active}
                  title={`${cfg.labelGu} તીર (C)`}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#362010] text-[#fff4d6] shadow-sm'
                      : 'text-[#422a16] hover:bg-[#ebdbc0]'
                  }`}
                >
                  <svg viewBox="0 0 26 12" className="h-3 w-5 shrink-0" aria-hidden="true">
                    <line
                      x1="2"
                      y1="6"
                      x2="18"
                      y2="6"
                      stroke={cfg.color}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <polygon
                      points="24,6 16,2 16,10"
                      fill={cfg.tipColor}
                      stroke={cfg.color}
                      strokeWidth="0.6"
                    />
                  </svg>
                  {cfg.labelGu}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-right 2x2 action cluster:
            [ આગ્નેય/અસ્ત્ર ]  [ પ્રહાર ]
            [      ઢાલ      ]  [  બાણ  ] */}
        <div className="pointer-events-auto flex items-end gap-4 sm:gap-5">
          {/* Left column: આગ્નેય (active Divyastra) ABOVE ઢાલ */}
          <div className="flex flex-col items-center gap-3 sm:gap-4">
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={onTouchAgneya}
                disabled={activeCharges <= 0}
                style={
                  activeCharges > 0
                    ? {
                        backgroundColor: activeAstra.bgColor,
                        borderColor: activeAstra.borderColor,
                      }
                    : undefined
                }
                className={`relative inline-flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 text-[10px] font-bold text-[#fff8eb] shadow-[0_6px_18px_rgba(48,14,4,0.38)] transition-transform active:scale-95 sm:h-14 sm:w-14 sm:text-[11px] whitespace-nowrap shrink-0 ${
                  activeCharges > 0
                    ? 'hover:brightness-110'
                    : 'cursor-not-allowed border-[#7a6458] bg-[#4a3a32]/75 text-[#d9ccc2] opacity-65'
                }`}
                aria-label={`${activeAstra.nameGu} (બાકી ${toGuNum(activeCharges)}/${toGuNum(activeAstra.maxCharges)})`}
                title={`${activeAstra.nameGu} (G / R)`}
              >
                <DivyastraIcon id={hud.activeDivyastra} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="leading-none">{activeAstra.shortLabelGu}</span>
                <span
                  aria-hidden="true"
                  className={`absolute -right-1 -top-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full border px-1 text-[10px] font-extrabold tabular-nums shadow-sm ${
                    activeCharges > 0
                      ? 'border-[#fff2b8] bg-[#2c1208] text-[#ffd966]'
                      : 'border-[#8a7a72] bg-[#362b25] text-[#c7b7ad]'
                  }`}
                >
                  {toGuNum(activeCharges)}
                </span>
              </button>
              <span className="hidden rounded bg-[#f8f0e0]/82 px-1.5 py-0.5 text-[10px] font-medium text-[#3b2412] sm:block">
                G
              </span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onPointerDown={() => onTouchShield(true)}
                onPointerUp={() => onTouchShield(false)}
                onPointerCancel={() => onTouchShield(false)}
                onPointerLeave={() => onTouchShield(false)}
                className={`inline-flex h-12 w-12 touch-none items-center justify-center rounded-full border-2 text-xs font-bold text-[#fff8eb] shadow-[0_6px_18px_rgba(32,16,6,0.34)] transition-transform active:scale-95 sm:h-14 sm:w-14 sm:text-sm whitespace-nowrap shrink-0 ${
                  hud.shieldBroken
                    ? 'border-[#b94437] bg-[#6e241c]/90'
                    : hud.shieldActive
                      ? 'border-[#ffe599] bg-[#c97e1c]'
                      : 'border-[#e6be6c] bg-[#6f4a1c]/92 hover:bg-[#825722]'
                }`}
                aria-label="ઢાલ રાખો"
                title="ઢાલ (Q / E / F)"
              >
                ઢાલ
              </button>
              <span className="hidden rounded bg-[#f8f0e0]/82 px-1.5 py-0.5 text-[10px] font-medium text-[#3b2412] sm:block">
                Q / E
              </span>
            </div>
          </div>

          {/* Right column: પ્રહાર ABOVE બાણ */}
          <div className="flex flex-col items-center gap-3 sm:gap-4">
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={onTouchDash}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#f2c464] bg-[#8f4416]/94 text-[11px] font-bold text-[#fff8eb] shadow-[0_6px_18px_rgba(32,16,6,0.34)] transition-transform hover:bg-[#a6501b] active:scale-95 sm:h-14 sm:w-14 sm:text-xs whitespace-nowrap shrink-0"
                aria-label="રથ-પ્રહાર"
                title="રથ-પ્રહાર (Shift)"
              >
                પ્રહાર
              </button>
              <span className="hidden rounded bg-[#f8f0e0]/82 px-1.5 py-0.5 text-[10px] font-medium text-[#3b2412] sm:block">
                Shift
              </span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onPointerDown={() => onTouchFire(true)}
                onPointerUp={() => onTouchFire(false)}
                onPointerCancel={() => onTouchFire(false)}
                onPointerLeave={() => onTouchFire(false)}
                className="inline-flex h-14 w-14 touch-none items-center justify-center rounded-full border-2 border-[#ffe299] bg-[#b55318]/96 text-sm font-bold text-[#fff8eb] shadow-[0_8px_22px_rgba(32,14,4,0.38)] transition-transform hover:bg-[#cb5f1d] active:scale-95 sm:h-16 sm:w-16 sm:text-base whitespace-nowrap shrink-0"
                aria-label="બાણ છોડો"
                title="બાણ (Space / ક્લિક)"
              >
                બાણ
              </button>
              <span className="hidden rounded bg-[#f8f0e0]/82 px-1.5 py-0.5 text-[10px] font-medium text-[#3b2412] sm:block">
                Space
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile compact bottom tray: Divyastra switcher + Arrow customization */}
      <div className="pointer-events-auto mt-2 flex flex-col items-center gap-1.5 md:hidden">
        <div
          role="group"
          aria-label="દિવ્યાસ્ત્ર પસંદગી"
          className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#6e4a2a]/38 bg-[#2e1a0e]/90 p-1 shadow-md"
        >
          {DIVYASTRA_PLAYABLE_ORDER.map((id) => {
            const cfg = DIVYASTRA_CONFIGS[id];
            const left = hud.divyastraCharges[id] ?? 0;
            const active = hud.activeDivyastra === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectDivyastra(id)}
                aria-pressed={active}
                className={`inline-flex min-h-[28px] items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-[#f8e7be] text-[#2b1608]'
                    : left > 0
                      ? 'text-[#f8ead0]'
                      : 'text-[#a8907e] opacity-60'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: cfg.color }}
                  aria-hidden="true"
                />
                {cfg.shortLabelGu} {toGuNum(left)}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="તીર પસંદગી"
          className="flex items-center gap-1 rounded-xl border border-[#6e4a2a]/38 bg-[#f8f0e0]/92 p-1 shadow-md"
        >
          {ARROW_STYLE_ORDER.map((id) => {
            const cfg = ARROW_STYLES[id];
            const active = hud.arrowStyle === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectArrowStyle(id)}
                aria-pressed={active}
                className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#362010] text-[#fff4d6] shadow-sm'
                    : 'text-[#422a16] hover:bg-[#ebdbc0]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full border border-black/25"
                  style={{ backgroundColor: cfg.color }}
                  aria-hidden="true"
                />
                {cfg.labelGu}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
