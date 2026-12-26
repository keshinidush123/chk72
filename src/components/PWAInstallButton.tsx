import { Download, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#6e4a2a]/35 bg-[#f8f0e0]/92 px-3.5 py-2 text-sm font-semibold text-[#2b1c12] shadow-sm transition-colors hover:bg-[#fff8ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b85d19] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 text-[#8c4716]" aria-hidden="true" />
        ઓફલાઇન ઇન્સ્ટોલ કરો
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#6e4a2a]/35 bg-[#f8f0e0]/92 px-3.5 py-2 text-sm font-semibold text-[#2b1c12] shadow-sm transition-colors hover:bg-[#fff8ea] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 text-[#8c4716]" aria-hidden="true" />
          હોમ સ્ક્રીન પર ઉમેરો
        </button>

        {showIOSGuide && (
          <div
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#231409]/65 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-[#6e4a2a]/40 bg-[#f9f1e2] p-6 text-left text-[#2b1c12] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-lg font-bold">iPhone / iPad પર ઇન્સ્ટોલ</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4f351e]">
                ૧. Safari માં <strong>Share</strong> બટન દબાવો.<br />
                ૨. નીચે સ્ક્રોલ કરીને <strong>Add to Home Screen</strong> પસંદ કરો.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#9c4514] py-2.5 text-sm font-bold text-[#fff8eb]"
              >
                બંધ કરો
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-lg border border-[#7c3518]/45 bg-[#2e1a0e]/92 px-3 py-1.5 text-xs font-semibold text-[#ffe8ba] shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-[#f2be54]" aria-hidden="true" />
      <span>ઓફલાઇન મોડ · રમત સરળ ચાલુ છે</span>
    </div>
  );
}
