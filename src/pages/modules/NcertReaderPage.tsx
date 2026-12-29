import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Loader2,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import type { ChapterData } from '../../types/study';

interface NcertReaderPageProps {
  chapter: ChapterData;
  isAutoLoading?: boolean;
  autoLoadError?: string;
  hasAiPack?: boolean;
  onRetryAutoLoad?: () => void;
  isGeneratingMore?: boolean;
  moreError?: string;
  onGenerateMore?: () => void;
}

export function NcertReaderPage({
  chapter,
  isAutoLoading = false,
  autoLoadError = '',
  hasAiPack = false,
  onRetryAutoLoad,
  isGeneratingMore = false,
  moreError = '',
  onGenerateMore,
}: NcertReaderPageProps) {
  const [expandedId, setExpandedId] = useState<string>(chapter.solutions[0]?.id || '');

  useEffect(() => {
    if (!expandedId || !chapter.solutions.some((s) => s.id === expandedId)) {
      setExpandedId(chapter.solutions[0]?.id || '');
    }
  }, [chapter.id, chapter.solutions, expandedId]);

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            Page 5A · NCERT Book &amp; Text Solutions
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            {chapter.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {chapter.bookName} · Chapter {chapter.chapterNumber} · Book Code{' '}
            <span className="font-mono text-xs">{chapter.ncertBookCode}</span>
          </p>
        </div>
        <a
          href={chapter.ncertPdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Download Official NCERT PDF</span>
          <ExternalLink className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
        </a>
      </header>

      {isAutoLoading && (
        <div
          role="status"
          aria-live="polite"
          className="mt-6 flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-xs font-medium text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-700 dark:text-blue-400" aria-hidden="true" />
          <span>
            Auto-loading full NCERT exercise Q&amp;A and step-by-step solutions for {chapter.title}… Cached locally once loaded.
          </span>
        </div>
      )}

      {(autoLoadError || moreError) && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{moreError || autoLoadError}</span>
          </div>
          {autoLoadError && onRetryAutoLoad && (
            <button
              type="button"
              onClick={onRetryAutoLoad}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-rose-300 bg-white px-3 font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Split Reader & Solutions Workspace */}
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Textbook Chapter Reader Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:sticky lg:top-32 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                Textbook Reader
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rationalized NCERT core sections
              </p>
            </div>
          </div>

          <div className="study-scroll mt-4 max-h-[56vh] overflow-y-auto pr-2 space-y-5 font-serif">
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {chapter.overview}
            </p>
            {chapter.longSummary.map((sec) => (
              <article
                key={sec.heading}
                className="border-t border-slate-100 pt-4 dark:border-slate-800"
              >
                <h3 className="font-sans text-sm font-bold text-slate-900 dark:text-slate-100">
                  {sec.heading}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {sec.explanation}
                </p>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {sec.keyPoints.map((kp) => (
                    <li key={kp}>{kp}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <a
              href={chapter.ncertPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Full Illustrated Chapter on ncert.nic.in</span>
            </a>
          </div>
        </section>

        {/* Right: Expandable Step-by-Step Solutions */}
        <section className="space-y-4 lg:col-span-7" aria-labelledby="solutions-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="solutions-heading"
                className="text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                Step-by-Step NCERT Exercise Solutions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chapter.solutions.length} questions · {hasAiPack ? 'AI Study Pack cached locally' : 'Tap any question to expand the derivation'}
              </p>
            </div>
            {onGenerateMore && (
              <button
                type="button"
                onClick={onGenerateMore}
                disabled={isGeneratingMore || isAutoLoading}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 disabled:opacity-50 dark:border-blue-800/70 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-950"
              >
                {isGeneratingMore ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isGeneratingMore ? 'Generating…' : 'Generate More Q&A'}</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {chapter.solutions.map((sol) => {
              const isOpen = expandedId === sol.id;
              return (
                <div key={sol.id} className="p-5 sm:p-6">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? '' : sol.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-start justify-between gap-4 text-left"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                          {sol.exercise}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{sol.difficulty}</span>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
                        {sol.question}
                      </h3>
                    </div>
                    <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <ol className="space-y-2.5 font-serif text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {sol.steps.map((step, idx) => (
                          <li key={idx} className="flex gap-3">
                            <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-slate-400 tabular-nums">
                              {idx + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                      <div className="mt-4 rounded-xl bg-emerald-50/70 px-4 py-3 text-sm border border-emerald-200/70 dark:bg-emerald-950/25 dark:border-emerald-900/50">
                        <span className="mr-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                          Final Answer:
                        </span>
                        <span className="font-mono text-[13px] text-slate-900 dark:text-slate-100">
                          {sol.finalAnswer}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {onGenerateMore && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onGenerateMore}
                disabled={isGeneratingMore || isAutoLoading}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-blue-300 bg-blue-50/50 px-5 text-sm font-semibold text-blue-800 transition-colors hover:border-blue-500 hover:bg-blue-50 disabled:opacity-50 dark:border-blue-800/80 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50"
              >
                {isGeneratingMore ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Generating 3 More Step-by-Step Solutions…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Generate More Q&amp;A (Saved Automatically)</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
