import { Sparkles, Trophy } from 'lucide-react';

interface XpToastProps {
  amount: number;
  reason: string;
  levelUpTitle?: string;
}

export function XpToast({ amount, reason, levelUpTitle }: XpToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 left-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-amber-300/80 bg-slate-950/95 px-4 py-3 text-white shadow-2xl shadow-indigo-900/30 backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 sm:left-6"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-sm">
        {levelUpTitle ? (
          <Trophy className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-bold text-amber-300 tabular-nums">
            +{amount} XP
          </span>
          {levelUpTitle && (
            <span className="rounded-full bg-indigo-500/30 px-2 py-0.5 text-[10px] font-bold text-indigo-200">
              Rank Up!
            </span>
          )}
        </div>
        <p className="truncate text-xs text-slate-200">
          {levelUpTitle ? `Unlocked ${levelUpTitle}` : reason}
        </p>
      </div>
    </div>
  );
}
