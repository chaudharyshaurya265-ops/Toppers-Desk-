import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { ClassLevel } from '../types/study';
import { CURRICULUM } from '../data/syllabus';
import { getLocalDateKey, XP_REWARDS } from '../lib/gamification';

interface WarmupQuestion {
  id: string;
  chapterTitle: string;
  subjectName: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface DailyWarmupWidgetProps {
  classId: ClassLevel;
  lastWarmupDate: string;
  completedScore?: number;
  onComplete: (score: number) => void;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function DailyWarmupWidget({
  classId,
  lastWarmupDate,
  completedScore,
  onComplete,
}: DailyWarmupWidgetProps) {
  const todayKey = getLocalDateKey();
  const alreadyCompletedToday = lastWarmupDate === todayKey;

  const questions = useMemo<WarmupQuestion[]>(() => {
    const pool: WarmupQuestion[] = [];
    for (const subj of CURRICULUM[classId].subjects) {
      for (const ch of subj.chapters) {
        for (const q of ch.mockQuestions) {
          if (q.options.length === 4) {
            pool.push({
              id: `${ch.id}-${q.id}`,
              chapterTitle: ch.title,
              subjectName: subj.meta.name,
              question: q.question,
              options: q.options,
              correctIndex: q.correctIndex,
              explanation: q.explanation,
            });
          }
        }
      }
    }
    if (pool.length <= 3) return pool;

    // Deterministic daily pick for the active class
    const seed = hashSeed(`${todayKey}-${classId}`);
    const picked: WarmupQuestion[] = [];
    const used = new Set<number>();
    let idx = seed % pool.length;
    let step = (seed % 7) + 3;
    if (step % pool.length === 0) step = 1;

    while (picked.length < 3 && used.size < pool.length) {
      if (!used.has(idx)) {
        used.add(idx);
        picked.push(pool[idx]);
      }
      idx = (idx + step) % pool.length;
    }
    return picked;
  }, [classId, todayKey]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);

  if (questions.length === 0) return null;

  const currentQ = questions[activeIdx];
  const currentChoice = selected[currentQ.id];
  const answeredCount = questions.filter((q) => selected[q.id] !== undefined).length;
  const score = questions.reduce(
    (sum, q) => (selected[q.id] === q.correctIndex ? sum + 1 : sum),
    0,
  );

  function handleSelectOption(optIdx: number) {
    if (selected[currentQ.id] !== undefined) return;
    setSelected((prev) => ({ ...prev, [currentQ.id]: optIdx }));
  }

  function handleNextOrFinish() {
    if (activeIdx < questions.length - 1) {
      setActiveIdx((i) => i + 1);
    } else {
      setFinished(true);
      onComplete(score);
    }
  }

  function handlePracticeAgain() {
    setSelected({});
    setActiveIdx(0);
    setFinished(false);
  }

  return (
    <section
      aria-labelledby="daily-warmup-heading"
      className="mt-10 overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/80 via-white to-fuchsia-50/50 p-6 shadow-sm sm:p-7 dark:border-indigo-900/60 dark:from-indigo-950/35 dark:via-slate-900 dark:to-fuchsia-950/20"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-indigo-700 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Daily 3-Question Brain Warmup · Class {classId}</span>
          </p>
          <h2
            id="daily-warmup-heading"
            className="mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-50"
          >
            {alreadyCompletedToday && !finished && answeredCount === 0
              ? 'Daily Warmup Complete — Bonus XP Claimed!'
              : 'Quick 2-Minute Active Recall Challenge'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 tabular-nums dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            {alreadyCompletedToday ? 'Claimed' : `+${XP_REWARDS.dailyWarmup} XP`}
          </span>
          {!finished && (
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
              {activeIdx + 1}/{questions.length}
            </span>
          )}
        </div>
      </div>

      {alreadyCompletedToday && !finished && answeredCount === 0 ? (
        <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-5 sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                You scored {completedScore ?? 3}/{questions.length} today!
              </div>
              <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90">
                Streak locked in. Come back tomorrow for 3 fresh Class {classId} questions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handlePracticeAgain}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay Warmup</span>
          </button>
        </div>
      ) : finished ? (
        <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-white/90 p-5 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-slate-900/80">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white shadow-md">
              <Flame className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <div className="text-base font-bold text-slate-900 tabular-nums dark:text-slate-50">
                Warmup Finished: {score} / {questions.length} Correct
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {score === 3
                  ? 'Perfect 3/3! Your board instincts are sharp today.'
                  : 'Great start! Jump into any subject below to keep building XP.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handlePracticeAgain}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Practice Again</span>
          </button>
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-slate-200/80 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span>
              {currentQ.subjectName} · {currentQ.chapterTitle}
            </span>
          </div>
          <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-900 sm:text-base dark:text-slate-100">
            {currentQ.question}
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {currentQ.options.map((opt, idx) => {
              const isAnswered = currentChoice !== undefined;
              const isCorrect = idx === currentQ.correctIndex;
              const isPicked = idx === currentChoice;

              let cls =
                'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200';
              if (isAnswered) {
                if (isCorrect) {
                  cls =
                    'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
                } else if (isPicked && !isCorrect) {
                  cls =
                    'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100';
                } else {
                  cls = 'border-slate-200 bg-slate-50/40 text-slate-400 dark:border-slate-800 dark:text-slate-600';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex min-h-[46px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm transition-all ${cls}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/80 font-mono text-[11px] font-bold text-slate-700 shadow-xs dark:bg-slate-800 dark:text-slate-200">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {isAnswered && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  )}
                  {isAnswered && isPicked && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {currentChoice !== undefined && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  {currentChoice === currentQ.correctIndex ? 'Spot on! ' : 'Quick recall: '}
                </strong>
                {currentQ.explanation}
              </p>
              <button
                type="button"
                onClick={handleNextOrFinish}
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-xs hover:brightness-105"
              >
                {activeIdx < questions.length - 1 ? 'Next Question →' : 'Finish Warmup →'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
