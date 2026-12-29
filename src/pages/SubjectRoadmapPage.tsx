import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Mic,
  NotebookPen,
  RotateCcw,
} from 'lucide-react';
import type {
  AppRoute,
  ChapterStatus,
  ClassLevel,
  StudentNoteRecord,
  SubjectKey,
} from '../types/study';
import { CURRICULUM } from '../data/syllabus';
import { getStatusDisplay } from '../lib/router';

interface SubjectRoadmapPageProps {
  classId: ClassLevel;
  subjectId: SubjectKey;
  statuses: Record<string, ChapterStatus>;
  notes: Record<string, StudentNoteRecord>;
  onChangeStatus: (chapterId: string, status: ChapterStatus) => void;
  onNavigate: (route: AppRoute) => void;
}

export function SubjectRoadmapPage({
  classId,
  subjectId,
  statuses,
  notes,
  onChangeStatus,
  onNavigate,
}: SubjectRoadmapPageProps) {
  const cls = CURRICULUM[classId];
  const subject = cls.subjects.find((s) => s.meta.key === subjectId) || cls.subjects[0];
  const { meta, chapters } = subject;

  const masteredCount = chapters.filter((c) => statuses[c.id] === 'learned').length;
  const revisionCount = chapters.filter((c) => statuses[c.id] === 'needs-revision').length;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-28 pt-8 sm:px-6">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
          {cls.label} · Chapter Roadmap
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          {meta.name}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {meta.bookTitle} · <span className="tabular-nums">{chapters.length}</span> chapters ·{' '}
          <span className="tabular-nums text-emerald-700 dark:text-emerald-400">
            {masteredCount} mastered
          </span>{' '}
          ·{' '}
          <span className="tabular-nums text-amber-700 dark:text-amber-400">
            {revisionCount} needs revision
          </span>
        </p>
      </header>

      {/* Clean Vertical Chapter Roadmap */}
      <ol className="mt-8 space-y-3">
        {chapters.map((ch) => {
          const status: ChapterStatus = statuses[ch.id] || 'unstarted';
          const statusMeta = getStatusDisplay(status);
          const hasNote = Boolean(notes[ch.id]?.content?.trim());

          return (
            <li
              key={ch.id}
              className="card-glow group rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 transition-all hover:-translate-y-0.5 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      page: 'chapter',
                      classId,
                      subjectId: meta.key,
                      chapterId: ch.id,
                    })
                  }
                  className="flex min-w-0 flex-1 items-start gap-4 text-left"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold tabular-nums ${
                      status === 'learned'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                        : status === 'needs-revision'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {String(ch.chapterNumber).padStart(2, '0')}
                  </span>

                  <div className="min-w-0">
                    <h2 className="text-base font-semibold leading-snug text-slate-900 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">
                      {ch.title}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className={`inline-flex items-center gap-1 font-medium ${statusMeta.colorClass}`}>
                        {status === 'learned' && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                        {status === 'needs-revision' && <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                        {status === 'unstarted' && <Circle className="h-3.5 w-3.5" aria-hidden="true" />}
                        {statusMeta.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{ch.estimatedWeightage}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{ch.estimatedReadTime}</span>
                      {hasNote && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400">
                            <NotebookPen className="h-3 w-3" aria-hidden="true" />
                            Notes saved
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </button>

                {/* Quick Action Icons */}
                <div className="flex shrink-0 items-center gap-1.5 pl-14 sm:pl-0">
                  <button
                    type="button"
                    title="Cycle revision status"
                    aria-label={`Toggle status for ${ch.title}`}
                    onClick={() => {
                      const next: ChapterStatus =
                        status === 'unstarted'
                          ? 'needs-revision'
                          : status === 'needs-revision'
                            ? 'learned'
                            : 'unstarted';
                      onChangeStatus(ch.id, next);
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-amber-400 hover:text-amber-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-amber-500"
                  >
                    {status === 'learned' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <RotateCcw className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    title="Jump to CBT Mock Test"
                    aria-label={`Open mock test for ${ch.title}`}
                    onClick={() =>
                      onNavigate({
                        page: 'module',
                        classId,
                        subjectId: meta.key,
                        chapterId: ch.id,
                        module: 'mock',
                      })
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-500"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="Jump to AI Oral Viva"
                    aria-label={`Open oral viva for ${ch.title}`}
                    onClick={() =>
                      onNavigate({
                        page: 'module',
                        classId,
                        subjectId: meta.key,
                        chapterId: ch.id,
                        module: 'viva',
                      })
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-500"
                  >
                    <Mic className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: 'chapter',
                        classId,
                        subjectId: meta.key,
                        chapterId: ch.id,
                      })
                    }
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
