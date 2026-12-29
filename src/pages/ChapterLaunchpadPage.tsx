import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileDown,
  FileText,
  NotebookPen,
  PlayCircle,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import { getSubjectAccent, XP_REWARDS } from '../lib/gamification';
import type {
  AppRoute,
  ChapterData,
  ChapterModule,
  ChapterStatus,
  MockResultRecord,
  StudentNoteRecord,
} from '../types/study';

interface ChapterLaunchpadPageProps {
  chapter: ChapterData;
  status: ChapterStatus;
  noteRecord?: StudentNoteRecord;
  lastMockResult?: MockResultRecord;
  onChangeStatus: (chapterId: string, status: ChapterStatus) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ChapterLaunchpadPage({
  chapter,
  status,
  noteRecord,
  lastMockResult,
  onChangeStatus,
  onNavigate,
}: ChapterLaunchpadPageProps) {
  const [copied, setCopied] = useState(false);

  const shareText = `Studying Class ${chapter.classLevel} ${chapter.subjectName} — "${chapter.title}" (${chapter.estimatedWeightage}) on Toppers Desk. Check out NCERT solutions, videos, summary notes, 10-year PYQs, CBT mock tests & AI oral viva! ${typeof window !== 'undefined' ? window.location.href : ''}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const accent = getSubjectAccent(chapter.subjectKey);

  const featureCards: Array<{
    module: ChapterModule;
    badge: string;
    title: string;
    desc: string;
    meta: string;
    icon: typeof BookOpen;
    featured?: boolean;
  }> = [
    {
      module: 'ncert',
      badge: 'Page 4A',
      title: 'NCERT Book & Exercise Text Solutions',
      desc: 'Official textbook link, overview, and step-by-step NCERT exercise Q&A auto-loaded and cached with Generate More Q&A.',
      meta: `${chapter.solutions.length} solved exercises`,
      icon: BookOpen,
    },
    {
      module: 'videos',
      badge: 'Page 4B',
      title: 'Video Classroom',
      desc: 'Curated one-shot buttons for Physics Wallah, Next Toppers, and NCERT line-by-line solutions plus custom lecture URLs.',
      meta: `${chapter.videos.length} sessions · 3 one-shots`,
      icon: PlayCircle,
    },
    {
      module: 'notes',
      badge: 'Page 4C',
      title: 'Deep Knowledge Engine',
      desc: '2-Min Brief / Long Summary plus 4 AI cards: Hidden Gems, Indian Real-Life Examples, Mistake Alerts & Mnemonics.',
      meta: chapter.customNotesPdfUrl ? 'Custom PDF linked · 4 cards' : 'Brief/Long + 4 Topper Cards',
      icon: Sparkles,
    },
    {
      module: 'studio',
      badge: 'Page 4D',
      title: 'My Personal Notes & Flash Revision',
      desc: 'Auto-saved chapter notepad paired side-by-side with the 2-Minute Brief in Flash Revision Mode, plus Print & Export.',
      meta: noteRecord?.content?.trim()
        ? 'Notes saved locally'
        : `+${XP_REWARDS.saveNotes} XP on first note`,
      icon: NotebookPen,
    },
    {
      module: 'pyqs',
      badge: 'Page 4E',
      title: '10-Year Board PYQs & Model Papers',
      desc: 'Filter 2016–2026 questions by marks (1M MCQ, 2M, 3M, 5M, Case Study) and toggle Board Marking Scheme answers.',
      meta: `${chapter.pyqs.length} PYQs · ${chapter.samplePapers.length} papers`,
      icon: FileText,
    },
    {
      module: 'mock',
      badge: 'Page 4F',
      title: 'Exam Arena: CBT Mock & AI Oral Viva',
      desc: 'Full-screen timed CBT Mock Test (+100 XP) and live voice-graded AI Oral Viva Studio (+150 XP) in one arena.',
      meta: lastMockResult
        ? `Best CBT: ${lastMockResult.accuracy}% · Viva ready`
        : `+${XP_REWARDS.completeMock}–${XP_REWARDS.passViva} XP arena`,
      icon: ClipboardCheck,
      featured: true,
    },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6">
      {/* Chapter Header Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                Class {chapter.classLevel} · {chapter.subjectName}
              </span>
              <span aria-hidden="true">·</span>
              <span>Chapter {chapter.chapterNumber}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{chapter.estimatedWeightage}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{chapter.estimatedReadTime}</span>
            </div>
            <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
              {chapter.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              {chapter.overview}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                onChangeStatus(
                  chapter.id,
                  status === 'learned' ? 'unstarted' : 'learned',
                )
              }
              aria-pressed={status === 'learned'}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                status === 'learned'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {status === 'learned'
                  ? 'Mastered'
                  : `Mark as Mastered (+${XP_REWARDS.masterChapter} XP)`}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onChangeStatus(
                  chapter.id,
                  status === 'needs-revision' ? 'unstarted' : 'needs-revision',
                )
              }
              aria-pressed={status === 'needs-revision'}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                status === 'needs-revision'
                  ? 'border-amber-500 bg-amber-500 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-amber-500 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Needs Revision</span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                navigator.clipboard?.writeText(shareText).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 whitespace-nowrap transition-colors hover:border-emerald-600 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>{copied ? 'Copied & Shared' : 'WhatsApp Share'}</span>
            </a>
          </div>
        </div>

        {/* Topics Row */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="font-semibold text-slate-800 dark:text-slate-200">Core syllabus topics:</span>
            {chapter.topics.map((t, idx) => (
              <span key={t} className="inline-flex items-center gap-2">
                {idx > 0 && <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>}
                <span>{t}</span>
              </span>
            ))}
          </div>
          {chapter.customNotesPdfUrl && (
            <a
              href={chapter.customNotesPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-800 hover:bg-blue-100 dark:border-blue-800/70 dark:bg-blue-950/50 dark:text-blue-300"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Custom PDF Notes</span>
              <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
            </a>
          )}
        </div>
      </section>

      {/* 6 Interactive Full-Screen Feature Launch Cards */}
      <section className="mt-10" aria-labelledby="launchpad-heading">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="launchpad-heading"
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Choose a Dedicated Workspace
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Each card opens its own distraction-free full-screen study page.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.module}
                type="button"
                onClick={() =>
                  onNavigate({
                    page: 'module',
                    classId: chapter.classLevel,
                    subjectId: chapter.subjectKey,
                    chapterId: chapter.id,
                    module: card.module,
                  })
                }
                className={`card-glow group flex flex-col justify-between rounded-2xl border p-6 text-left transition-all duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  card.featured
                    ? 'border-indigo-500/70 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white hover:border-indigo-400'
                    : `border-slate-200 bg-white text-slate-900 ${accent.borderHover} dark:border-slate-800 dark:bg-slate-900 dark:text-slate-50`
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        card.featured
                          ? 'bg-blue-500/20 text-sky-300 border border-blue-400/25'
                          : 'bg-slate-100 text-blue-700 group-hover:bg-blue-700 group-hover:text-white dark:bg-slate-800 dark:text-blue-400 dark:group-hover:bg-blue-600 dark:group-hover:text-white transition-colors'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span
                      className={`font-mono text-[11px] font-medium ${
                        card.featured ? 'text-slate-400' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {card.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-bold tracking-tight leading-snug">
                    {card.title}
                  </h3>
                  <p
                    className={`mt-2 text-sm leading-relaxed ${
                      card.featured
                        ? 'text-slate-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {card.desc}
                  </p>
                </div>

                <div
                  className={`mt-6 flex items-center justify-between border-t pt-4 text-xs font-semibold ${
                    card.featured
                      ? 'border-white/10 text-sky-300'
                      : 'border-slate-100 text-blue-700 dark:border-slate-800 dark:text-blue-400'
                  }`}
                >
                  <span
                    className={
                      card.featured
                        ? 'font-normal text-slate-300'
                        : 'font-normal text-slate-500 dark:text-slate-400'
                    }
                  >
                    {card.meta}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    Open
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
