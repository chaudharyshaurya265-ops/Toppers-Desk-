import { useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileDown,
  Loader2,
  Play,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import type { ChapterData, PYQMarkFilter } from '../../types/study';
import { getYoutubeSearchUrl } from '../../lib/constants';

interface PyqBankPageProps {
  chapter: ChapterData;
  isAutoLoading?: boolean;
  autoLoadError?: string;
  hasAiPack?: boolean;
  onRetryAutoLoad?: () => void;
  isGeneratingMore?: boolean;
  moreError?: string;
  onGenerateMore?: () => void;
}

const FILTERS: Array<{ value: PYQMarkFilter; label: string }> = [
  { value: 'All', label: 'All' },
  { value: '1-Mark MCQ', label: '1M MCQ' },
  { value: '2-Mark', label: '2M' },
  { value: '3-Mark', label: '3M' },
  { value: '5-Mark', label: '5M' },
  { value: 'Case-Study Based', label: 'Case Study' },
];

export function PyqBankPage({
  chapter,
  isAutoLoading = false,
  autoLoadError = '',
  hasAiPack = false,
  onRetryAutoLoad,
  isGeneratingMore = false,
  moreError = '',
  onGenerateMore,
}: PyqBankPageProps) {
  const [filter, setFilter] = useState<PYQMarkFilter>('All');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const visible =
    filter === 'All'
      ? chapter.pyqs
      : chapter.pyqs.filter((q) => q.category === filter);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            Page 5D · 10-Year PYQ &amp; Model Paper Bank
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            {chapter.title} — Board PYQs (2016–2026)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Filter by mark category and reveal official step-wise CBSE marking schemes.
            {hasAiPack ? ' AI PYQ pack cached locally.' : ''}
          </p>
        </div>
        {onGenerateMore && (
          <button
            type="button"
            onClick={onGenerateMore}
            disabled={isGeneratingMore || isAutoLoading}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {isGeneratingMore ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isGeneratingMore ? 'Generating PYQs…' : 'Generate More PYQs'}</span>
          </button>
        )}
      </header>

      {isAutoLoading && (
        <div
          role="status"
          aria-live="polite"
          className="mt-6 flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-xs font-medium text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-700 dark:text-blue-400" aria-hidden="true" />
          <span>
            Auto-loading 1M, 2M, 3M, 5M &amp; Case-Study Board PYQs for {chapter.title}… Cached locally once loaded.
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

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {FILTERS.map((f) => {
            const active = filter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setFilter(f.value)}
                className={`min-h-[38px] shrink-0 rounded-lg border px-4 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
          Showing {visible.length} of {chapter.pyqs.length}
        </span>
      </div>

      {/* PYQ List */}
      <div className="mt-5 space-y-4">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No {filter} questions available for this chapter. Try selecting “All”.
          </div>
        ) : (
          visible.map((q) => {
            const isOpen = Boolean(revealed[q.id]);
            return (
              <article
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    CBSE {q.year}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{q.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{q.setLabel}</span>
                </div>

                <p className="mt-3 text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                  {q.question}
                </p>

                {q.options && (
                  <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm text-slate-700 dark:text-slate-300">
                    {q.options.map((opt, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <span className="mr-2 font-mono text-xs font-semibold text-slate-500">
                          ({String.fromCharCode(65 + idx)})
                        </span>
                        {opt}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealed((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    aria-expanded={isOpen}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isOpen ? 'Hide Marking Scheme Answer' : 'Reveal Marking Scheme Answer'}
                    </span>
                  </button>

                  <a
                    href={getYoutubeSearchUrl(q.videoQuery)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Watch Video Solution</span>
                  </a>
                </div>

                {isOpen && (
                  <div className="mt-4 space-y-3 rounded-xl border border-slate-200/70 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                    <div>
                      <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Board Model Answer
                      </div>
                      <p className="mt-1 font-serif text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                        {q.boardAnswer}
                      </p>
                    </div>
                    <div className="border-t border-slate-200/70 pt-3 dark:border-slate-700">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Marking Scheme Breakdown
                      </div>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                        {q.markingScheme.map((ms) => (
                          <li key={ms}>{ms}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {onGenerateMore && (
        <div className="mt-6">
          <button
            type="button"
            onClick={onGenerateMore}
            disabled={isGeneratingMore || isAutoLoading}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-blue-300 bg-blue-50/50 px-5 text-sm font-semibold text-blue-800 transition-colors hover:border-blue-500 hover:bg-blue-50 disabled:opacity-50 dark:border-blue-800/80 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50"
          >
            {isGeneratingMore ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Generating 4 Fresh Board PYQs…</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Generate More Board PYQs (Saved Automatically)</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Downloadable CBSE Model Papers */}
      <section className="mt-12">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
          CBSE Model &amp; Sample Question Papers
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {chapter.samplePapers.map((sp) => (
            <div
              key={sp.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {sp.type} · {sp.year}
                </div>
                <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {sp.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {sp.duration} · Max Marks: {sp.maxMarks}
                </p>
              </div>
              <a
                href={sp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download PDF</span>
                <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
