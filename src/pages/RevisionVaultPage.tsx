import { ArrowRight, CheckCircle2, NotebookPen, RotateCcw } from 'lucide-react';
import type { AppRoute, ChapterStatus, StudentNoteRecord } from '../types/study';
import { getAllChapters } from '../data/syllabus';

interface RevisionVaultPageProps {
  statuses: Record<string, ChapterStatus>;
  notes: Record<string, StudentNoteRecord>;
  onNavigate: (route: AppRoute) => void;
}

export function RevisionVaultPage({
  statuses,
  notes,
  onNavigate,
}: RevisionVaultPageProps) {
  const savedChapters = getAllChapters().filter(
    (ch) =>
      statuses[ch.id] === 'needs-revision' || Boolean(notes[ch.id]?.content?.trim()),
  );

  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
          Personal Exam Workspace
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          My Saved Notes &amp; Revision Vault
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Every chapter marked “Needs Revision” or holding your personal notes appears here for rapid exam-morning recall.
        </p>
      </header>

      {savedChapters.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <NotebookPen className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
            Your Revision Vault is empty
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Mark any chapter as “Needs Revision” or jot notes inside its Summary &amp; Notes Studio.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'class', classId: '10' })}
            className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Browse Class 10 Chapters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {savedChapters.map((ch) => {
            const status = statuses[ch.id];
            const note = notes[ch.id]?.content?.trim();
            return (
              <article
                key={ch.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Class {ch.classLevel} · {ch.subjectName}
                    </span>
                    <span className="tabular-nums">{ch.estimatedWeightage}</span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-50">
                    {ch.title}
                  </h2>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-medium">
                    {status === 'needs-revision' && (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Needs Revision
                      </span>
                    )}
                    {status === 'learned' && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Mastered
                      </span>
                    )}
                    {note && (
                      <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400">
                        <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
                        Saved Notes
                      </span>
                    )}
                  </div>

                  {note && (
                    <pre className="mt-4 max-h-36 overflow-hidden whitespace-pre-wrap rounded-xl bg-slate-50 p-3.5 font-sans text-xs leading-relaxed text-slate-700 border border-slate-200/70 dark:bg-slate-950 dark:text-slate-300 dark:border-slate-800">
                      {note}
                    </pre>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: 'module',
                        classId: ch.classLevel,
                        subjectId: ch.subjectKey,
                        chapterId: ch.id,
                        module: 'notes',
                      })
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
                  >
                    <span>Open Notes Studio</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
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
                    className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Chapter Launchpad
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
