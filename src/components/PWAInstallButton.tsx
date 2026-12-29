import { useState } from 'react';
import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu';
  onAction?: () => void;
}

export function PWAInstallButton({ variant = 'header', onAction }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Hide when already launched as an installed standalone app
  if (isInstalled) {
    return null;
  }

  async function handleClick() {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      {variant === 'menu' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3 text-sm font-semibold text-white shadow-sm hover:brightness-105"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Install Toppers Desk App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          title="Install Toppers Desk on your phone or computer"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:px-3"
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Install App</span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setShowGuide(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3
                    id="pwa-install-guide-title"
                    className="text-base font-bold text-slate-900 dark:text-slate-50"
                  >
                    Install Toppers Desk
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isIOS ? 'iPhone & iPad (Safari)' : 'Android & Mobile Browsers'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-950/70">
                  <Share className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>
                    Open the shared app link in <strong>Safari</strong> and tap the <strong>Share</strong> button at the bottom.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-950/70">
                  <Download className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>
                    Scroll down, tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-950/70">
                  <MoreVertical className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>
                    Open the live app link in <strong>Google Chrome</strong> (not inside a preview frame) and tap the <strong>⋮ Menu</strong> button at top-right.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-950/70">
                  <Download className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>
                    Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) to download Toppers Desk to your phone.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
