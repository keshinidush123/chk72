import { useState } from 'react';
import { FileText, X } from 'lucide-react';
import {
  DIVYASTRA_LORE_ENTRIES,
  DIVYASTRA_SHOT_SEQUENCE,
  PDF_ASSET_URL,
  SHOT_SEQUENCE,
  TIER_DEFINITIONS,
} from '../game/types';
import { toGuNum } from '../game/format';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function GuideModal({ open, onClose }: GuideModalProps) {
  const [tab, setTab] = useState<'chakravyuh' | 'divyastra'>('chakravyuh');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#24150a]/62 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
      onClick={onClose}
    >
      <div
        className="panel-enter flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#6e4a2a]/40 bg-[#f9f2e4] text-[#2b1c12] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#6e4a2a]/20 px-6 py-4">
          <div>
            <h2 id="guide-title" className="font-display text-xl font-bold text-[#2b180b] sm:text-2xl">
              {tab === 'chakravyuh'
                ? 'દ્રોણ પર્વ — ૭ સ્તરીય ચક્રવ્યૂહ રચના'
                : 'મહાભારત — દિવ્યાસ્ત્રો અને તેની અસર'}
            </h2>
            <p className="mt-0.5 text-xs text-[#614228]">
              {tab === 'chakravyuh'
                ? 'મહાભારત, દ્રોણ પર્વ (૭.૩૩.૧૨ · ૭.૩૪.૨–૩, ૯–૧૦, ૧૫, ૧૮–૨૦) · કુલ ૭૨ રક્ષક ટુકડીઓ'
                : 'કુરુક્ષેત્ર યુદ્ધમાં પ્રયોજાયેલા ૯ મહા-દિવ્યાસ્ત્રો (૭ રમતમાં ઉપલબ્ધ)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="બંધ કરો"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#6e4a2a]/25 text-[#4a311b] transition-colors hover:bg-[#efe3cb] shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Clean 2-tab bar */}
        <div className="flex gap-2 border-b border-[#6e4a2a]/16 bg-[#f2e7d2] px-6 py-2">
          <button
            type="button"
            onClick={() => setTab('chakravyuh')}
            className={`min-h-[36px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              tab === 'chakravyuh'
                ? 'bg-[#7c3518] text-[#fff6e5] shadow-sm'
                : 'text-[#4a311b] hover:bg-[#e5d4b4]'
            }`}
          >
            ચક્રવ્યૂહ ૭૨
          </button>
          <button
            type="button"
            onClick={() => setTab('divyastra')}
            className={`min-h-[36px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              tab === 'divyastra'
                ? 'bg-[#7c3518] text-[#fff6e5] shadow-sm'
                : 'text-[#4a311b] hover:bg-[#e5d4b4]'
            }`}
          >
            દિવ્યાસ્ત્રો (૯)
          </button>
        </div>

        {/* Scrollable editorial body */}
        <div className="parchment-scroll overflow-y-auto px-6 py-5 space-y-6">
          {tab === 'chakravyuh' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#6e4a2a]/16 pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#7d4214]">સૈન્યનો અગ્રભાગ (ઉત્તર પ્રવેશદ્વાર)</p>
                  <p className="mt-0.5 text-sm font-medium text-[#2b1c12]">
                    દ્રોણ (વ્યૂહના નેતા) · લક્ષ્મણ (દુર્યોધનપુત્ર) + ૧૦,૦૦૦ ધનુર્ધરો
                  </p>
                </div>
                <a
                  href={PDF_ASSET_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#6e4a2a]/32 bg-[#efe2c6] px-3.5 py-2 text-xs font-semibold text-[#3a2210] transition-colors hover:bg-[#e5d2ad] whitespace-nowrap shrink-0"
                >
                  <FileText className="h-4 w-4 text-[#8c4716]" aria-hidden="true" />
                  મૂળ PDF જુઓ
                </a>
              </div>

              <div>
                <h3 className="font-display mb-2.5 text-base font-bold text-[#3b2210]">
                  ૧. સાત સ્તરની રચના
                </h3>
                <div className="overflow-x-auto rounded-lg border border-[#6e4a2a]/24">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#7c3518] text-[#fff6e5]">
                        <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">સ્તર</th>
                        <th className="px-3.5 py-2.5 font-semibold">કોણ (નામ)</th>
                        <th className="px-3.5 py-2.5 font-semibold">ગતિ અને ભૂમિકા</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right whitespace-nowrap">ટુકડીઓ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#6e4a2a]/14">
                      {TIER_DEFINITIONS.map((t) => (
                        <tr key={t.tier} className="hover:bg-[#f2e6cf]/65">
                          <td className="px-3.5 py-2.5 font-semibold text-[#3b2210] whitespace-nowrap">
                            <span
                              className="mr-2 inline-block h-3 w-3 rounded-sm border border-[#2b1c12]/30 align-middle"
                              style={{ backgroundColor: t.colorBase }}
                              aria-hidden="true"
                            />
                            સ્તર {toGuNum(t.tier)}
                          </td>
                          <td className="px-3.5 py-2.5 font-medium text-[#2b1c12]">
                            {t.defendersGu}
                            <span className="ml-1.5 text-[11px] text-[#6a4c32]">({t.verseRef})</span>
                          </td>
                          <td className="px-3.5 py-2.5 text-[#4c331d]">{t.motionGu}</td>
                          <td className="px-3.5 py-2.5 text-right font-semibold text-[#3b2210] tabular-nums">
                            {toGuNum(t.unitCount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="font-display mb-2.5 text-base font-bold text-[#3b2210]">
                  ૨. છ દૃશ્ય-ક્રમ (શોટ બાય શોટ)
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {SHOT_SEQUENCE.map((shot) => (
                    <div
                      key={shot.number}
                      className="rounded-lg border border-[#6e4a2a]/20 bg-[#f4ebd8] px-3.5 py-2.5"
                    >
                      <p className="text-xs font-bold text-[#7c3518]">
                        {toGuNum(shot.number)}. {shot.titleGu}
                      </p>
                      <p className="mt-0.5 text-xs text-[#3b2412]">{shot.descGu}</p>
                      <p className="mt-1 text-[11px] text-[#6e5034]">કેમેરા: {shot.cameraGu}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <h3 className="font-display mb-2.5 text-base font-bold text-[#3b2210]">
                  ૧. અસ્ત્ર અને તેની અસર
                </h3>
                <div className="overflow-x-auto rounded-lg border border-[#6e4a2a]/24">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#7c3518] text-[#fff6e5]">
                        <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">અસ્ત્ર</th>
                        <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">કોના હાથે</th>
                        <th className="px-3.5 py-2.5 font-semibold">દૃશ્યમાં અસર</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#6e4a2a]/14">
                      {DIVYASTRA_LORE_ENTRIES.map((item) => (
                        <tr key={item.nameGu} className="hover:bg-[#f2e6cf]/65">
                          <td className="px-3.5 py-2.5 font-bold text-[#3b2210] whitespace-nowrap">
                            {item.nameGu}
                            {!item.playable && (
                              <span className="ml-1.5 text-[10px] font-medium text-[#7c4f2b]">
                                (ઇતિહાસ)
                              </span>
                            )}
                          </td>
                          <td className="px-3.5 py-2.5 text-[#5a3b20] whitespace-nowrap">
                            {item.wieldersGu}
                          </td>
                          <td className="px-3.5 py-2.5 text-[#2b1c12]">{item.effectGu}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="font-display mb-2.5 text-base font-bold text-[#3b2210]">
                  ૨. દિવ્યાસ્ત્ર દૃશ્ય-ક્રમ (૬ શોટ)
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {DIVYASTRA_SHOT_SEQUENCE.map((shot) => (
                    <div
                      key={shot.number}
                      className="rounded-lg border border-[#6e4a2a]/20 bg-[#f4ebd8] px-3.5 py-2.5"
                    >
                      <p className="text-xs font-bold text-[#7c3518]">
                        {toGuNum(shot.number)}. {shot.titleGu}
                      </p>
                      <p className="mt-0.5 text-xs text-[#3b2412]">{shot.descGu}</p>
                      <p className="mt-1 text-[11px] text-[#6e5034]">કેમેરા: {shot.cameraGu}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
