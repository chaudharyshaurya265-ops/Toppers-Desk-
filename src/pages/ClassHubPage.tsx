import {
  ArrowRight,
  FileCheck2,
  Flame,
  NotebookPen,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  AppRoute,
  ChapterStatus,
  ClassLevel,
  GamificationState,
  StudentNoteRecord,
  StudentProfile,
} from '../types/study';
import { CURRICULUM, getAllChapters } from '../data/syllabus';
import { getRankForXp, getSubjectAccent } from '../lib/gamification';
import { DailyWarmupWidget } from '../components/DailyWarmupWidget';

interface ClassHubPageProps {
  classId: ClassLevel;
  statuses: Record<string, ChapterStatus>;
  notes: Record<string, StudentNoteRecord>;
  studentProfile?: StudentProfile | null;
  streakCount?: number;
  gamification: GamificationState;
  onCompleteWarmup: (score: number) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ClassHubPage({
  classId,
  statuses,
  notes,
  studentProfile,
  streakCount = 1,
  gamification,
  onCompleteWarmup,
  onNavigate,
}: ClassHubPageProps) {
  const firstName = studentProfile?.name?.trim().split(/\s+/)[0] || '';
  const cls = CURRICULUM[classId];
  const classChapters = cls.subjects.flatMap((s) => s.chapters);
  const masteredCount = classChapters.filter((c) => statuses[c.id] === 'learned').length;
  const revisionCount = classChapters.filter((c) => statuses[c.id] === 'needs-revision').length;
  const pct = classChapters.length
    ? Math.round((masteredCount / classChapters.length) * 100)
    : 0;

  const allChapters = getAllChapters();
  const continueRevising = classChapters.filter(
    (ch) => statuses[ch.id] === 'needs-revision' || Boolean(notes[ch.id]?.content?.trim()),
  );
  const vaultCount = allChapters.filter(
    (ch) => statuses[ch.id] === 'needs-revision' || Boolean(notes[ch.id]?.content?.trim()),
  ).length;

  const rank = getRankForXp(gamification.xp);

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6">
      {/* Class Banner + XP/Rank Progress + Syllabus Progress */}
      <section className="unicorn-mesh relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:p-10 dark:border-slate-800 dark:bg-slate-900">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-gradient-to-br from-indigo-500/18 via-violet-500/12 to-sky-400/15 blur-3xl dark:from-indigo-500/25 dark:via-violet-500/18"
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-indigo-700 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {cls.boardBadge} · Class Hub
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 tabular-nums dark:text-orange-400">
                <Flame className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                {streakCount} Day Streak
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
              {studentProfile
                ? `Welcome, ${firstName}! Your Class ${classId} AI Study Hub is Ready`
                : `${cls.label} Study Dashboard`}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {cls.subtitle}. Pick any subject below to launch its roadmap, deep knowledge hub, PYQs, and exam arena.
            </p>
          </div>

          {/* Switch Class Quick Control */}
          <div className="inline-flex shrink-0 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['9', '10', '12'] as ClassLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onNavigate({ page: 'class', classId: lvl })}
                className={`min-h-[36px] rounded-md px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  lvl === classId
                    ? 'bg-white text-blue-800 shadow-sm dark:bg-slate-900 dark:text-blue-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Class {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Dual Progress Strip: Live XP Rank + Overall Syllabus Progress */}
        <div className="relative mt-8 grid gap-5 border-t border-slate-100 pt-6 md:grid-cols-2 dark:border-slate-800">
          {/* XP & Topper Rank Card */}
          <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-r from-amber-50/70 via-white to-orange-50/40 p-4 dark:border-amber-900/50 dark:from-amber-950/25 dark:via-slate-900/80 dark:to-orange-950/20">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${rank.current.badgeGradient} text-white shadow-sm`}
                >
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
                    Level {rank.current.level}: {rank.current.title}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {rank.next
                      ? `${rank.xpNeededForNext} XP to Level ${rank.next.level} (${rank.next.title})`
                      : 'Max Rank Achieved'}
                  </div>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-amber-700 tabular-nums dark:text-amber-300">
                {gamification.xp} XP
              </span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-amber-100/80 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-fuchsia-500 transition-all duration-500"
                style={{ width: `${Math.max(rank.progressPct, gamification.xp > 0 ? 5 : 2)}%` }}
              />
            </div>
          </div>

          {/* Syllabus Progress */}
          <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Overall Syllabus Progress
              </span>
              <span className="font-mono text-sm font-bold text-indigo-700 tabular-nums dark:text-indigo-300">
                {pct}%
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums dark:text-slate-400">
              <strong className="text-emerald-700 dark:text-emerald-400">{masteredCount}</strong>{' '}
              mastered ·{' '}
              <strong className="text-amber-700 dark:text-amber-400">{revisionCount}</strong> needs
              revision · {classChapters.length} chapters total
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500 transition-all duration-500"
                style={{ width: `${Math.max(pct, masteredCount > 0 ? 5 : 0)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Daily 3-Question Brain Warmup Widget */}
      <DailyWarmupWidget
        classId={classId}
        lastWarmupDate={gamification.lastWarmupDate}
        completedScore={gamification.warmupCompletedScore}
        onComplete={onCompleteWarmup}
      />

      {/* Continue Revising Shelf */}
      {continueRevising.length > 0 && (
        <section className="mt-10" aria-labelledby="continue-revising-heading">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2
                id="continue-revising-heading"
                className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
              >
                Continue Revising
              </h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Jump back into chapters marked Needs Revision or holding your personal notes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'vault' })}
              className="shrink-0 text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
            >
              View All Vault →
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {continueRevising.slice(0, 3).map((ch) => {
              const accent = getSubjectAccent(ch.subjectKey);
              const hasNote = Boolean(notes[ch.id]?.content?.trim());
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() =>
                    onNavigate({
                      page: 'chapter',
                      classId: ch.classLevel,
                      subjectId: ch.subjectKey,
                      chapterId: ch.id,
                    })
                  }
                  className={`card-glow group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 ${accent.tintCard} ${accent.borderHover}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className={accent.textAccent}>
                        {ch.subjectName} · Ch {ch.chapterNumber}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        {statuses[ch.id] === 'needs-revision' ? (
                          <>
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Needs Revision
                          </>
                        ) : (
                          'Notes Saved'
                        )}
                      </span>
                    </div>
                    <h3 className="mt-1.5 line-clamp-1 text-sm font-bold text-slate-900 dark:text-slate-50">
                      {ch.title}
                    </h3>
                    {hasNote && (
                      <p className="mt-1 line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                        {notes[ch.id].content}
                      </p>
                    )}
                  </div>
                  <div className={`mt-3 inline-flex items-center gap-1 text-xs font-semibold ${accent.textAccent}`}>
                    <span>Resume Chapter</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Subject Cards Grid with Subject-Specific Accents */}
      <section className="mt-10" aria-labelledby="subjects-grid-heading">
        <h2
          id="subjects-grid-heading"
          className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
        >
          Subjects
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Click any subject to view its complete chapter roadmap.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cls.subjects.map(({ meta, chapters }) => {
            const accent = getSubjectAccent(meta.key);
            const mastered = chapters.filter((c) => statuses[c.id] === 'learned').length;
            const revising = chapters.filter((c) => statuses[c.id] === 'needs-revision').length;
            const subPct = chapters.length ? Math.round((mastered / chapters.length) * 100) : 0;

            return (
              <button
                key={meta.key}
                type="button"
                onClick={() => onNavigate({ page: 'subject', classId, subjectId: meta.key })}
                className={`card-glow group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-all duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 ${accent.borderHover} ${accent.ringColor} dark:border-slate-800 dark:bg-slate-900`}
              >
                {meta.imageUrl ? (
                  <div className="relative h-36 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={meta.imageUrl}
                      alt={`${meta.name} cover visual`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
                    <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${accent.barGradient}`} />
                    <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between text-white">
                      <h3 className="text-lg font-bold tracking-tight">{meta.name}</h3>
                      <span className="text-xs font-medium text-slate-200 tabular-nums">
                        {chapters.length} chapters
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className={`relative px-5 pt-6 pb-4 ${meta.surfaceTintClass}`}>
                    <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${accent.barGradient}`} />
                    <div className="flex items-end justify-between gap-2">
                      <h3 className={`text-lg font-bold tracking-tight ${accent.textAccent}`}>
                        {meta.name}
                      </h3>
                      <span className="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
                        {chapters.length} chapters
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {meta.bookTitle}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {meta.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      <span>
                        {mastered} mastered{revising > 0 ? ` · ${revising} revising` : ''}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {subPct}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${accent.barGradient} transition-all`}
                        style={{ width: `${Math.max(subPct, mastered > 0 ? 6 : 0)}%` }}
                      />
                    </div>
                    <div className={`mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold ${accent.textAccent}`}>
                      <span>Open Chapter Roadmap</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Exam Resource Portals */}
      <section className="mt-12" aria-labelledby="portals-heading">
        <h2
          id="portals-heading"
          className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
        >
          Quick Exam Resource Portals
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'sample-papers' })}
            className="card-glow group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
                <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Full-Length CBSE Sample Papers
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Official 2025–26 Sample Question Papers and step-wise Marking Schemes across all board subjects.
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-700 dark:group-hover:text-blue-400" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'vault' })}
            className="card-glow group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                <NotebookPen className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  My Saved Notes &amp; Revision Vault
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {vaultCount}
                  </span>{' '}
                  chapters pinned for exam-morning revision or holding personal study notes.
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-700 dark:group-hover:text-blue-400" />
          </button>
        </div>
      </section>
    </main>
  );
}
