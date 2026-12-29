import { useMemo, useState } from 'react';
import {
  ArrowRight,
  FileText,
  Flame,
  MessageSquareText,
  Mic,
  NotebookPen,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  AppRoute,
  ChapterData,
  ChapterStatus,
  ClassLevel,
  StudentProfile,
} from '../types/study';
import { CURRICULUM, getAllChapters, searchChapters } from '../data/syllabus';
import { STUDY_IMAGES } from '../lib/constants';

interface LandingPageProps {
  statuses: Record<string, ChapterStatus>;
  studentProfile?: StudentProfile | null;
  streakCount?: number;
  onNavigate: (route: AppRoute) => void;
  onOpenTutor: () => void;
}

export function LandingPage({
  statuses,
  studentProfile,
  streakCount = 1,
  onNavigate,
  onOpenTutor,
}: LandingPageProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const firstName = studentProfile?.name?.trim().split(/\s+/)[0] || '';
  const allChapters = useMemo(() => getAllChapters(), []);
  const heroHits = useMemo<ChapterData[]>(
    () => (heroQuery.trim() ? searchChapters(heroQuery).slice(0, 6) : []),
    [heroQuery],
  );

  const classCards: Array<{ level: ClassLevel; tag: string; desc: string; highlight: string }> = [
    {
      level: '9',
      tag: 'Foundation Year',
      desc: 'Build rock-solid Maths, Science, Social Science, English & Hindi fundamentals early.',
      highlight: 'NCERT Solutions · Summary Studio · Viva',
    },
    {
      level: '10',
      tag: 'Most Popular · Board Year',
      desc: 'Complete 81 chapters across Maths, Science, SST, English & Hindi with 10-year Board PYQs.',
      highlight: 'Full Syllabus · 2016–2026 PYQs · Exam Arena',
    },
    {
      level: '12',
      tag: 'Senior Secondary Boards',
      desc: 'High-weightage Physics, Chemistry, Maths, Biology, English & Hindi board mastery.',
      highlight: 'Derivations · Case Studies · Oral Viva',
    },
  ];

  return (
    <main className="unicorn-mesh relative overflow-x-clip">
      {/* Vibrant animated mesh gradient orbs */}
      <div
        aria-hidden="true"
        className="animate-float-orb pointer-events-none absolute -top-24 -left-16 -z-10 h-[380px] w-[380px] rounded-full bg-gradient-to-br from-blue-500/20 via-indigo-500/18 to-violet-500/15 blur-3xl dark:from-blue-600/25 dark:via-indigo-600/22 dark:to-violet-600/18"
      />
      <div
        aria-hidden="true"
        className="animate-float-orb-slow pointer-events-none absolute top-10 right-[-6rem] -z-10 h-[340px] w-[340px] rounded-full bg-gradient-to-bl from-fuchsia-400/15 via-indigo-400/15 to-sky-400/18 blur-3xl dark:from-fuchsia-600/18 dark:via-indigo-600/18 dark:to-sky-500/14"
      />

      <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
        {/* Hero Section */}
        <section className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-indigo-700 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {studentProfile
                  ? `Welcome, ${firstName}! Your Class ${studentProfile.classLevel} AI Study Hub is Ready`
                  : 'CBSE Class 9, 10 & 12 · Academic Session 2026–27'}
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 tabular-nums dark:text-orange-400">
                <Flame className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                {streakCount} Day Streak
              </span>
            </div>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08] dark:text-slate-50">
              Study every CBSE chapter like a{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-fuchsia-600 bg-clip-text text-transparent dark:from-blue-400 dark:via-indigo-300 dark:to-fuchsia-400">
                top board scorer.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              One focused multi-page workspace for NCERT solutions, video classrooms, smart notes, 10-year board PYQs, CBT mock tests, and voice-graded AI oral vivas.
            </p>

            {/* Live Global Hero Search */}
            <div className="relative mt-7 max-w-xl">
              <label htmlFor="landing-hero-search" className="sr-only">
                Search any chapter, formula, or PYQ
              </label>
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="landing-hero-search"
                type="text"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder="Search any chapter, formula, or PYQ…"
                className="h-12 w-full rounded-xl border border-slate-300/90 bg-white/95 pl-11 pr-4 text-sm text-slate-900 shadow-sm backdrop-blur-sm placeholder:text-slate-400 transition-all focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/12 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              {heroQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-14 z-30 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
                  {heroHits.length === 0 ? (
                    <div className="px-4 py-5 text-center text-sm text-slate-500 dark:text-slate-400">
                      No results for “{heroQuery}”. Try “Trigonometry”, “Light”, or “Ray Optics”.
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {heroHits.map((ch) => (
                        <li key={ch.id}>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({
                                page: 'chapter',
                                classId: ch.classLevel,
                                subjectId: ch.subjectKey,
                                chapterId: ch.id,
                              })
                            }
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {ch.title}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                Class {ch.classLevel} · {ch.subjectName} · {ch.estimatedWeightage}
                              </div>
                            </div>
                            <span className="shrink-0 text-xs font-semibold text-blue-700 dark:text-blue-400">
                              Open →
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    page: 'class',
                    classId: studentProfile?.classLevel || '10',
                  })
                }
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <span>
                  {studentProfile
                    ? `Open Class ${studentProfile.classLevel} Hub`
                    : 'Start Class 10 Prep'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    page: 'class',
                    classId: studentProfile?.classLevel === '12' ? '10' : '12',
                  })
                }
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white/90 px-5 py-3 text-sm font-semibold text-slate-800 backdrop-blur-sm transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <span>
                  {studentProfile?.classLevel === '12'
                    ? 'Explore Class 10'
                    : 'Explore Class 12'}
                </span>
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>
                <strong className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {allChapters.length}
                </strong>{' '}
                structured NCERT chapters
              </span>
              <span aria-hidden="true">·</span>
              <span>6 dedicated study pages per chapter</span>
              <span aria-hidden="true">·</span>
              <span>Works in English &amp; Hinglish</span>
            </div>
          </div>

          {/* Right Editorial Hero Visual */}
          <div className="lg:col-span-5">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <img
                src={STUDY_IMAGES.heroDesk}
                alt="Minimalist sunlit student desk prepared for CBSE board revision"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/15 bg-slate-950/55 p-4 text-white backdrop-blur-md">
                <div className="text-[11px] font-medium text-sky-300">
                  Featured Board Studio
                </div>
                <div className="mt-0.5 text-base font-semibold">
                  AI Oral Viva Examiner · Live Speech Grading
                </div>
                <p className="mt-1 text-xs text-slate-200/90">
                  Practice answering Class 10 &amp; 12 NCERT questions aloud and get instant keyword-level feedback.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      page: 'module',
                      classId: '10',
                      subjectId: 'science',
                      chapterId: 's10-9',
                      module: 'viva',
                    })
                  }
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-sky-300"
                >
                  <span>Try Live Oral Viva</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Choose Your Class Cards */}
        <section id="choose-class" className="mt-16" aria-labelledby="choose-class-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="choose-class-heading"
                className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
              >
                Choose Your Class
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Open your class hub to explore subjects, roadmaps, and board resources.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {classCards.map(({ level, tag, desc, highlight }) => {
              const cls = CURRICULUM[level];
              const chapters = cls.subjects.flatMap((s) => s.chapters);
              const mastered = chapters.filter((c) => statuses[c.id] === 'learned').length;
              const pct = chapters.length ? Math.round((mastered / chapters.length) * 100) : 0;

              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onNavigate({ page: 'class', classId: level })}
                  className={`card-glow group flex flex-col justify-between rounded-2xl border p-6 text-left transition-all duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    studentProfile?.classLevel === level || (!studentProfile && level === '10')
                      ? 'border-indigo-300 bg-gradient-to-b from-indigo-50/75 via-white to-white dark:border-indigo-700/80 dark:from-indigo-950/40 dark:to-slate-900'
                      : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                      {tag}
                    </div>
                    <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                      {cls.label}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {desc}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums dark:text-slate-400">
                      <span>
                        {cls.subjects.length} subjects · {chapters.length} chapters
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {pct}% mastered
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all"
                        style={{ width: `${Math.max(pct, 4)}%` }}
                      />
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-500 dark:text-slate-400">{highlight}</span>
                      <ArrowRight
                        className="h-4 w-4 text-blue-700 transition-transform group-hover:translate-x-1 dark:text-blue-400"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Feature Showcase Bento Grid */}
        <section className="mt-16" aria-labelledby="bento-heading">
          <h2
            id="bento-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            Built for Focused Board Preparation
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Every tool opens its own full-screen workspace — no cramped tabs or clutter.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Large Bento Card 1 */}
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'module',
                  classId: '10',
                  subjectId: 'science',
                  chapterId: 's10-9',
                  module: 'viva',
                })
              }
              className="card-glow group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-7 text-left text-white transition-all hover:-translate-y-0.5 hover:border-indigo-500 lg:col-span-7 dark:border-slate-800"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300 border border-blue-400/25">
                <Mic className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="mt-8">
                <h3 className="text-xl font-bold tracking-tight">AI Oral Viva Examiner</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
                  Full-screen voice interview studio with live audio waveforms. Hear board questions spoken aloud, answer via microphone, and get instant NCERT keyword grading plus ideal answers read back to you.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                  Launch Viva Studio <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>

            {/* Bento Card 2 */}
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'module',
                  classId: '10',
                  subjectId: 'mathematics',
                  chapterId: 'm10-8',
                  module: 'pyqs',
                })
              }
              className="card-glow group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-300 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="mt-8">
                <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  10-Year Board PYQs
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  2016–2026 board questions neatly filtered by 1M MCQ, 2M, 3M, 5M, and Case Study with toggleable step-wise marking schemes.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Browse PYQ Bank <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>

            {/* Bento Card 3 */}
            <button
              type="button"
              onClick={() => onNavigate({ page: 'vault' })}
              className="card-glow group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-300 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                <NotebookPen className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="mt-8">
                <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  Smart Revision Vault
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  All chapters marked Needs Revision and your auto-saved personal notes gathered into one exam-morning workspace with Flash Revision Mode.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Open Revision Vault <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>

            {/* Bento Card 4 */}
            <button
              type="button"
              onClick={onOpenTutor}
              className="card-glow group flex flex-col justify-between rounded-2xl border border-slate-200 bg-gradient-to-br from-blue-50/80 via-indigo-50/60 to-fuchsia-50/40 p-7 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-300 lg:col-span-7 dark:border-slate-800 dark:from-blue-950/35 dark:via-indigo-950/30 dark:to-fuchsia-950/20 dark:hover:border-indigo-700"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-white dark:bg-blue-600">
                <MessageSquareText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="mt-8">
                <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  24/7 AI Doubt Tutor
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Available from every single page in a sleek slide-over drawer. Ask by typing or voice in English or Hinglish, automatically grounded in the exact chapter you are studying.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Ask a Doubt Now <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
