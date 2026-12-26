import { BookOpen, Play, Volume2, VolumeX } from 'lucide-react';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  DifficultyMode,
  LEVEL_CONFIGS,
  LEVEL_ORDER,
  LevelId,
  SavedStats,
  TOTAL_GUARDIANS,
} from '../game/types';
import { formatGuTime, toGuNum } from '../game/format';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  onStart: () => void;
  onOpenGuide: () => void;
  muted: boolean;
  onToggleMute: () => void;
  stats: SavedStats;
  difficulty: DifficultyMode;
  level: LevelId;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onSelectLevel: (level: LevelId) => void;
}

export function TitleOverlay({
  onStart,
  onOpenGuide,
  muted,
  onToggleMute,
  stats,
  difficulty,
  level,
  onSelectDifficulty,
  onSelectLevel,
}: TitleOverlayProps) {
  const activeLevel = LEVEL_CONFIGS[level];

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-7">
      {/* Subtle top-right install, audio & reference actions */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <PWAInstallButton />
        <button
          type="button"
          onClick={onOpenGuide}
          className="pointer-events-auto inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#6e4a2a]/35 bg-[#f8f0e0]/92 px-3.5 py-2 text-xs font-semibold text-[#2b1c12] shadow-sm transition-colors hover:bg-[#fff8ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b85d19] sm:text-sm whitespace-nowrap shrink-0"
        >
          <BookOpen className="h-4 w-4 text-[#8c4716]" aria-hidden="true" />
          દ્રોણ પર્વ માર્ગદર્શિકા
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'અવાજ ચાલુ કરો' : 'અવાજ બંધ કરો'}
          className="pointer-events-auto inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-[#6e4a2a]/35 bg-[#f8f0e0]/92 text-[#2b1c12] shadow-sm transition-colors hover:bg-[#fff8ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b85d19] shrink-0"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-[#7c3f14]" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#7c3f14]" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Center focal title lockup with difficulty & level design selectors */}
      <div className="my-auto flex flex-col items-center text-center panel-enter">
        <div className="pointer-events-auto flex w-full max-w-md flex-col items-center rounded-2xl border border-[#6e4a2a]/32 bg-[#f7eedc]/92 px-5 py-5 shadow-[0_18px_50px_rgba(24,14,6,0.34)] sm:px-8 sm:py-6">
          {/* Bespoke 7-ring lotus wheel emblem matching selected level theme */}
          <svg
            viewBox="0 0 88 88"
            className="mb-2 h-14 w-14 sm:h-16 sm:w-16"
            aria-hidden="true"
          >
            {activeLevel.theme.ringColors.map((rc, idx) => {
              const r = 40 - idx * 5.6;
              return (
                <circle
                  key={idx}
                  cx="44"
                  cy="44"
                  r={r}
                  fill={rc.base}
                  fillOpacity={0.78 + idx * 0.03}
                  stroke={rc.stroke}
                  strokeWidth="1.35"
                />
              );
            })}
            <circle cx="44" cy="44" r="2.6" fill="#ffe082" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="44"
                y1="4"
                x2="44"
                y2="13"
                stroke={activeLevel.theme.ringColors[0].stroke}
                strokeWidth="1.6"
                transform={`rotate(${deg} 44 44)`}
              />
            ))}
          </svg>

          <p className="mb-0.5 text-[11px] font-medium tracking-wide text-[#6b4728]">
            મહાભારત · દ્રોણ પર્વ · ૧૩મો દિવસ
          </p>

          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#2b180b] sm:text-5xl">
            ચક્રવ્યૂહ ૭૨
          </h1>

          <p className="mt-1.5 text-xs leading-relaxed text-[#4f351e] sm:text-sm">
            સાત ફરતા ઘેરા અને {toGuNum(TOTAL_GUARDIANS)} યોદ્ધાઓને ભેદીને
            કેન્દ્રમાં સ્થિર દુર્યોધન સુધી પહોંચો.
          </p>

          {/* Difficulty Mode Selector (સરળ / મધ્યમ / કઠિન) */}
          <div className="mt-4 w-full">
            <p className="mb-1.5 text-[11px] font-semibold text-[#5c3d22]">કઠિનાઈ</p>
            <div
              role="group"
              aria-label="કઠિનાઈ પસંદ કરો"
              className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#6e4a2a]/25 bg-[#e9d9bd]/75 p-1"
            >
              {DIFFICULTY_ORDER.map((mode) => {
                const cfg = DIFFICULTY_CONFIGS[mode];
                const isActive = difficulty === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSelectDifficulty(mode)}
                    aria-pressed={isActive}
                    className={`min-h-[36px] rounded-md px-2 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#8f4214] text-[#fff8eb] shadow-sm'
                        : 'text-[#422a16] hover:bg-[#f7eedc]/80'
                    }`}
                  >
                    {cfg.labelGu}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Level & Battlefield Design Selector (લેવલ ૧ / ૨ / ૩) */}
          <div className="mt-3 w-full">
            <p className="mb-1.5 text-[11px] font-semibold text-[#5c3d22]">લેવલ અને રણભૂમિ</p>
            <div
              role="group"
              aria-label="લેવલ પસંદ કરો"
              className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#6e4a2a]/25 bg-[#e9d9bd]/75 p-1"
            >
              {LEVEL_ORDER.map((lvlId) => {
                const cfg = LEVEL_CONFIGS[lvlId];
                const isActive = level === lvlId;
                return (
                  <button
                    key={lvlId}
                    type="button"
                    onClick={() => onSelectLevel(lvlId)}
                    aria-pressed={isActive}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#3c2413] text-[#ffefd0] shadow-sm'
                        : 'text-[#422a16] hover:bg-[#f7eedc]/80'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/25"
                      style={{ backgroundColor: cfg.theme.groundBase }}
                      aria-hidden="true"
                    />
                    {cfg.labelGu}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] font-medium text-[#5c3d22]">
              {activeLevel.titleGu} · {activeLevel.subtitleGu}
            </p>
          </div>

          {/* Primary Start CTA */}
          <button
            type="button"
            onClick={onStart}
            className="mt-4 inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-lg bg-[#9c4514] px-8 py-2.5 text-base font-bold text-[#fff8eb] shadow-[0_8px_20px_rgba(116,44,10,0.32)] transition-transform duration-150 hover:bg-[#b25119] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b180b] whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            યુદ્ધ શરૂ કરો
          </button>

          {/* Quiet local record line (unboxed metadata) */}
          {(stats.bestScore > 0 || stats.victories > 0) && (
            <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 text-[11px] text-[#5c4028] tabular-nums">
              <span>શ્રેષ્ઠ ગુણ: {toGuNum(stats.bestScore)}</span>
              <span aria-hidden="true">·</span>
              <span>શ્રેષ્ઠ સ્તર: {toGuNum(stats.highestTier)}/૭</span>
              {stats.highestLevelCleared > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>વિજય લેવલ: {toGuNum(stats.highestLevelCleared)}/૩</span>
                </>
              )}
              {stats.bestTimeSec !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>સમય: {formatGuTime(stats.bestTimeSec)}</span>
                </>
              )}
            </p>
          )}
        </div>
      </div>

      {/* Single flat control hint line at bottom */}
      <div className="flex justify-center">
        <p className="rounded-lg bg-[#2b1b10]/80 px-4 py-1.5 text-[11px] font-medium text-[#f9f0dc] sm:text-xs">
          WASD / તીર કી: રથ · માઉસ / Space: બાણ · G: દિવ્યાસ્ત્ર (૧ વાર) · Q / E / F: ઢાલ · Shift: પ્રહાર · Esc: વિરામ
        </p>
      </div>
    </div>
  );
}
