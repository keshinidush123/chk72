import { ArrowRight, Home, Play, RotateCcw } from 'lucide-react';
import {
  DIFFICULTY_CONFIGS,
  HudSnapshot,
  LEVEL_CONFIGS,
  SavedStats,
} from '../game/types';
import { formatGuTime, toGuNum } from '../game/format';

interface StatusModalProps {
  hud: HudSnapshot;
  stats: SavedStats;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onHome: () => void;
}

export function StatusModal({
  hud,
  stats,
  onResume,
  onRestart,
  onNextLevel,
  onHome,
}: StatusModalProps) {
  if (hud.state !== 'PAUSED' && hud.state !== 'VICTORY' && hud.state !== 'GAME_OVER') {
    return null;
  }

  const isVictory = hud.state === 'VICTORY';
  const isPause = hud.state === 'PAUSED';
  const hasNextLevel = isVictory && hud.level < 3;
  const lvlCfg = LEVEL_CONFIGS[hud.level];
  const diffCfg = DIFFICULTY_CONFIGS[hud.difficulty];

  const heading = isPause
    ? 'વિરામ'
    : isVictory
      ? `${lvlCfg.labelGu} ભેદાયો!`
      : 'અભિમન્યુ વીરગતિ પામ્યા';

  const subtitle = isPause
    ? 'યુદ્ધ આગળ વધારવા માટે તૈયાર છો?'
    : isVictory
      ? hasNextLevel
        ? `${lvlCfg.titleGu} જીતી લીધું — હવે આગળની કઠિન રણભૂમિ માટે તૈયાર થાઓ.`
        : 'ત્રણેય લેવલ અને કર્ણિકાના સ્થિર દુર્યોધન પરાજિત થયા!'
      : `તમે ${lvlCfg.labelGu} માં સ્તર ${toGuNum(hud.deepestTier)} સુધી પહોંચ્યા. ફરી પ્રયાસ કરો.`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#231409]/62 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="panel-enter w-full max-w-md rounded-xl border border-[#6e4a2a]/40 bg-[#f9f1e2] p-7 text-center text-[#2b1c12] shadow-2xl">
        <p className="text-xs font-semibold text-[#7d4214]">
          {lvlCfg.labelGu} · {lvlCfg.titleGu} · {diffCfg.labelGu}
        </p>
        <h2 className="font-display mt-1.5 text-3xl font-extrabold text-[#2b180b]">
          {heading}
        </h2>
        <p className="mt-2 text-sm text-[#4f351e]">{subtitle}</p>

        {/* Clean tabular stats */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#6e4a2a]/18 py-4 text-left tabular-nums">
          <div>
            <p className="text-[11px] text-[#6d4e32]">ગુણ</p>
            <p className="text-xl font-bold text-[#2b180b]">{toGuNum(hud.score)}</p>
          </div>
          <div>
            <p className="text-[11px] text-[#6d4e32]">શ્રેષ્ઠ ગુણ</p>
            <p className="text-xl font-bold text-[#8c4314]">{toGuNum(stats.bestScore)}</p>
          </div>
          <div>
            <p className="text-[11px] text-[#6d4e32]">પહોંચેલું સ્તર</p>
            <p className="text-lg font-bold text-[#2b180b]">{toGuNum(hud.deepestTier)} / ૭</p>
          </div>
          <div>
            <p className="text-[11px] text-[#6d4e32]">પરાજિત રક્ષકો</p>
            <p className="text-lg font-bold text-[#2b180b]">
              {toGuNum(hud.defeatedCount)} / {toGuNum(hud.totalGuardians)}
            </p>
          </div>
          <div className="col-span-2 flex items-center justify-between pt-1 text-xs text-[#593c23]">
            <span>સમય: {formatGuTime(hud.elapsedSec)}</span>
            {stats.victories > 0 && <span>કુલ વિજય: {toGuNum(stats.victories)}</span>}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {isPause && (
            <button
              type="button"
              onClick={onResume}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#9c4514] px-6 py-2.5 text-sm font-bold text-[#fff8eb] transition-colors hover:bg-[#b25119] whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              ચાલુ રાખો
            </button>
          )}
          {hasNextLevel && (
            <button
              type="button"
              onClick={onNextLevel}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#9c4514] px-6 py-2.5 text-sm font-bold text-[#fff8eb] transition-colors hover:bg-[#b25119] whitespace-nowrap shrink-0"
            >
              આગળનું લેવલ
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              isPause || hasNextLevel
                ? 'border border-[#6e4a2a]/35 bg-[#efe2c6] text-[#2b1c12] hover:bg-[#e5d2ad]'
                : 'bg-[#9c4514] text-[#fff8eb] hover:bg-[#b25119]'
            }`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            ફરી રમો
          </button>
          <button
            type="button"
            onClick={onHome}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#6e4a2a]/32 bg-[#f5ebda] px-4 py-2.5 text-sm font-semibold text-[#3b2412] transition-colors hover:bg-[#eadcc1] whitespace-nowrap shrink-0"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            મુખ્ય પૃષ્ઠ
          </button>
        </div>
      </div>
    </div>
  );
}
