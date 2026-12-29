import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  CheckSquare,
  Compass,
  ExternalLink,
  FileDown,
  Lightbulb,
  Link2,
  Loader2,
  NotebookPen,
  PencilLine,
  Printer,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import type {
  AppRoute,
  ChapterData,
  TopperNotesData,
} from '../../types/study';
import { sanitizeExternalUrl } from '../../lib/contentCache';

interface SummaryNotesPageProps {
  chapter: ChapterData;
  isAutoLoading?: boolean;
  autoLoadError?: string;
  hasAiPack?: boolean;
  onRetryAutoLoad?: () => void;
  topperNotes?: TopperNotesData;
  isLoadingTopper?: boolean;
  topperError?: string;
  onGenerateTopperNotes?: () => void;
  onSaveCustomPdfUrl?: (chapterId: string, url: string) => void;
  onNavigate?: (route: AppRoute) => void;
}

export function SummaryNotesPage({
  chapter,
  isAutoLoading = false,
  autoLoadError = '',
  hasAiPack = false,
  onRetryAutoLoad,
  topperNotes,
  isLoadingTopper = false,
  topperError = '',
  onGenerateTopperNotes,
  onSaveCustomPdfUrl,
  onNavigate,
}: SummaryNotesPageProps) {
  const [summaryMode, setSummaryMode] = useState<'brief' | 'long'>('brief');
  const [editingPdf, setEditingPdf] = useState(false);
  const [pdfInput, setPdfInput] = useState(chapter.customNotesPdfUrl || '');
  const [pdfError, setPdfError] = useState('');

  useEffect(() => {
    setPdfInput(chapter.customNotesPdfUrl || '');
    setEditingPdf(false);
    setPdfError('');
  }, [chapter.id, chapter.customNotesPdfUrl]);

  function handleSavePdfUrl() {
    const trimmed = pdfInput.trim();
    if (!trimmed) {
      onSaveCustomPdfUrl?.(chapter.id, '');
      setPdfError('');
      setEditingPdf(false);
      return;
    }
    const clean = sanitizeExternalUrl(trimmed);
    if (!clean) {
      setPdfError(
        'Enter a valid public https:// or http:// link (for example, a Google Drive share URL).',
      );
      return;
    }
    onSaveCustomPdfUrl?.(chapter.id, clean);
    setPdfInput(clean);
    setPdfError('');
    setEditingPdf(false);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6">
      <header className="no-print flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
            Page 4C · Deep Knowledge &amp; Topper Intelligence Hub
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            {chapter.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Brief/Long summaries paired with 4 AI-powered Deep Knowledge cards crafted for CBSE full marks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigate && (
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'module',
                  classId: chapter.classLevel,
                  subjectId: chapter.subjectKey,
                  chapterId: chapter.id,
                  module: 'studio',
                })
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-sm hover:brightness-105"
            >
              <NotebookPen className="h-4 w-4" aria-hidden="true" />
              <span>Open My Personal Notes Studio</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print</span>
          </button>
        </div>
      </header>

      {isAutoLoading && (
        <div
          role="status"
          aria-live="polite"
          className="no-print mt-6 flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-xs font-medium text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-700 dark:text-blue-400" aria-hidden="true" />
          <span>
            Auto-loading 2-minute brief, formula sheet, and detailed summary for {chapter.title}… Cached locally once ready.
          </span>
        </div>
      )}

      {autoLoadError && (
        <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{autoLoadError}</span>
          </div>
          {onRetryAutoLoad && (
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

      {/* Brief / Long Summary Toggle */}
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setSummaryMode('brief')}
              className={`min-h-[36px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                summaryMode === 'brief'
                  ? 'bg-white text-indigo-800 shadow-sm dark:bg-slate-800 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              2-Minute Exam-Morning Brief
            </button>
            <button
              type="button"
              onClick={() => setSummaryMode('long')}
              className={`min-h-[36px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                summaryMode === 'long'
                  ? 'bg-white text-indigo-800 shadow-sm dark:bg-slate-800 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Detailed Long Summary
            </button>
          </div>
          {(hasAiPack || topperNotes) && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Cached locally for instant offline revision
            </span>
          )}
        </div>

        {summaryMode === 'brief' ? (
          <div className="mt-5 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                High-Yield Quick Points
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {chapter.briefSummary.bullets.map((b, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-indigo-700 tabular-nums dark:text-indigo-400">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4 lg:col-span-5">
              {chapter.briefSummary.formulasOrDates.length > 0 && (
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Formula &amp; Key Fact Sheet
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs">
                    {chapter.briefSummary.formulasOrDates.map((f) => (
                      <li key={f.label} className="border-b border-slate-200/60 pb-2 last:border-0 last:pb-0 dark:border-slate-800">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{f.label}</div>
                        <div className="mt-0.5 font-mono text-indigo-700 dark:text-indigo-300">{f.expression}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{f.note}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {chapter.briefSummary.examTips.length > 0 && (
                <div className="rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/25">
                  <h3 className="text-xs font-bold text-amber-900 dark:text-amber-300">
                    Quick Scoring Tips
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-950/90 dark:text-amber-100/90">
                    {chapter.briefSummary.examTips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {chapter.longSummary.map((sec) => (
              <article
                key={sec.heading}
                className="border-t border-slate-100 pt-5 first:border-0 first:pt-0 dark:border-slate-800"
              >
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {sec.heading}
                </h3>
                <p className="mt-2 font-serif text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {sec.explanation}
                </p>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs text-slate-600 dark:text-slate-400">
                  {sec.keyPoints.map((kp) => (
                    <li key={kp}>{kp}</li>
                  ))}
                </ul>
                {sec.workedExample && (
                  <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                    <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                      Worked Example
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {sec.workedExample.problem}
                    </p>
                    <p className="mt-1.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                      {sec.workedExample.solution}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 4 Deep Knowledge Intelligence Cards */}
      <section className="mt-8" aria-labelledby="deep-knowledge-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="deep-knowledge-heading"
              className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              <Award className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>4 Deep Knowledge Cards (AI-Crafted &amp; Cached)</span>
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Topper-level NCERT hidden gems, relatable Indian daily-life examples, mistake alerts, and mnemonics.
            </p>
          </div>
          {onGenerateTopperNotes && (
            <button
              type="button"
              onClick={onGenerateTopperNotes}
              disabled={isLoadingTopper}
              className="no-print inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-indigo-800 disabled:opacity-60 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              {isLoadingTopper ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Crafting Insights…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{topperNotes ? 'Refresh Deep Knowledge' : 'Generate Deep Knowledge'}</span>
                </>
              )}
            </button>
          )}
        </div>

        {topperError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{topperError}</span>
          </div>
        )}

        {isLoadingTopper && !topperNotes && (
          <div className="mt-5 rounded-3xl border border-indigo-200/80 bg-indigo-50/60 p-10 text-center dark:border-indigo-900/60 dark:bg-indigo-950/30">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-indigo-700 dark:text-indigo-400" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-indigo-950 dark:text-indigo-100">
              Building your 4 Deep Knowledge Cards…
            </p>
            <p className="mt-1 text-xs text-indigo-800/80 dark:text-indigo-300/80">
              Extracting NCERT hidden gems, Indian real-life analogies, examiner mistake alerts, and mnemonics for {chapter.title}.
            </p>
          </div>
        )}

        {!topperNotes && !isLoadingTopper && (
          <div className="mt-5 rounded-3xl border border-dashed border-indigo-300 bg-indigo-50/40 p-8 text-center dark:border-indigo-800/80 dark:bg-indigo-950/20">
            <Award className="mx-auto h-8 w-8 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100">
              Generate Deep Knowledge Cards for {chapter.title}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              One click creates all 4 topper intelligence cards tailored strictly to NCERT and caches them locally for instant exam-morning revision.
            </p>
            {onGenerateTopperNotes && (
              <button
                type="button"
                onClick={onGenerateTopperNotes}
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-indigo-700 px-5 text-xs font-semibold text-white hover:bg-indigo-800 dark:bg-indigo-600"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Generate 4 Deep Knowledge Cards</span>
              </button>
            )}
          </div>
        )}

        {topperNotes && (
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {/* Card 1: NCERT Line-by-Line Hidden Gems */}
            <article className="card-glow rounded-3xl border border-blue-200/80 bg-white p-6 dark:border-blue-900/60 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <Award className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                    1. NCERT Line-by-Line Hidden Gems
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tricky lines &amp; concepts frequently tested in 1M MCQs / Assertion-Reason
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5">
                {topperNotes.lineByLineHighlights.map((item, idx) => (
                  <li
                    key={`${item.topic}-${idx}`}
                    className="rounded-xl border border-blue-100 bg-blue-50/45 p-3.5 dark:border-blue-900/40 dark:bg-blue-950/25"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-blue-700 dark:text-blue-400">{item.topic}</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {item.ncertRef}
                      </span>
                    </div>
                    <p className="mt-1 font-serif text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      {item.highlight}
                    </p>
                  </li>
                ))}
              </ul>
            </article>

            {/* Card 2: Real-Life Connection & Concept Clarity */}
            <article className="card-glow rounded-3xl border border-emerald-200/80 bg-white p-6 dark:border-emerald-900/60 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                    2. Real-Life Connection &amp; Concept Clarity
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Relatable Indian daily-life examples so concepts stick forever
                  </p>
                </div>
              </div>
              {topperNotes.realLifeExamples && topperNotes.realLifeExamples.length > 0 ? (
                <ul className="mt-4 space-y-2.5">
                  {topperNotes.realLifeExamples.map((ex, idx) => (
                    <li
                      key={`${ex.concept}-${idx}`}
                      className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 dark:border-emerald-900/40 dark:bg-emerald-950/25"
                    >
                      <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        {ex.concept}
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                        {ex.indianExample}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Why it clicks: {ex.whyItWorks}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-200">
                  These notes were cached before Indian real-life examples were added. Click{' '}
                  <strong>Refresh Deep Knowledge</strong> above to populate relatable everyday analogies for {chapter.title}.
                </div>
              )}
            </article>

            {/* Card 3: Board Examiner's Mistake Alert */}
            <article className="card-glow rounded-3xl border border-rose-200/80 bg-white p-6 dark:border-rose-900/60 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                    3. Board Examiner&apos;s Mistake Alert
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Top common mistakes &amp; exact fixes to score full step-wise marks
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-2.5">
                {topperNotes.examTrapAlerts.map((alert, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-rose-100 bg-rose-50/55 p-3.5 text-xs dark:border-rose-900/40 dark:bg-rose-950/25"
                  >
                    <div className="font-semibold text-rose-900 dark:text-rose-200">
                      Trap #{idx + 1}: <span className="font-normal">{alert.trap}</span>
                    </div>
                    <div className="mt-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                      Full-Marks Fix: <span className="font-normal">{alert.fix}</span>
                    </div>
                  </div>
                ))}
              </div>
              {topperNotes.quickRecallChecklist.length > 0 && (
                <div className="mt-4 rounded-xl border border-emerald-200/70 bg-emerald-50/55 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <h4 className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                    <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Exam-Morning Self-Check</span>
                  </h4>
                  <ul className="mt-2 space-y-1 text-xs text-emerald-950/90 dark:text-emerald-100/90">
                    {topperNotes.quickRecallChecklist.map((check) => (
                      <li key={check} className="flex items-start gap-2">
                        <span aria-hidden="true" className="font-mono text-emerald-700 dark:text-emerald-400">
                          [ ]
                        </span>
                        <span>{check}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>

            {/* Card 4: Mnemonics, Formulas & Quick Memory Tricks */}
            <article className="card-glow rounded-3xl border border-amber-200/80 bg-white p-6 dark:border-amber-900/60 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                  <Lightbulb className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                    4. Mnemonics &amp; Quick Memory Tricks
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Shortcuts, memory hooks &amp; must-draw diagram/formula blueprints
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-2.5">
                {topperNotes.mnemonics.map((m, idx) => (
                  <div
                    key={`${m.title}-${idx}`}
                    className="rounded-xl border border-amber-100 bg-amber-50/60 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/20"
                  >
                    <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      {m.title}
                    </div>
                    <p className="mt-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {m.trick}
                    </p>
                    <p className="mt-1 text-[11px] text-amber-900/80 dark:text-amber-200/80">
                      Recalls: {m.remembers}
                    </p>
                  </div>
                ))}
              </div>
              {topperNotes.diagramsAndFormulas.length > 0 && (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {topperNotes.diagramsAndFormulas.map((d, idx) => (
                    <div
                      key={`${d.label}-${idx}`}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {d.label}
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-indigo-700 dark:text-indigo-300">
                        {d.detail}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {d.boardNote}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>
        )}
      </section>

      {/* Custom PDF Note Link Card */}
      <section className="no-print mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-indigo-700 dark:bg-slate-800 dark:text-indigo-400">
              <Link2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                Custom PDF Note Link
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Attach your own public Google Drive or handwritten PDF link for {chapter.title}. Saved locally and copyright-safe.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {chapter.customNotesPdfUrl && !editingPdf && (
              <a
                href={chapter.customNotesPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-700 px-4 text-xs font-semibold text-white hover:bg-indigo-800 dark:bg-indigo-600"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                <span>Open PDF Notes</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
              </a>
            )}
            {onSaveCustomPdfUrl && !editingPdf && (
              <button
                type="button"
                onClick={() => setEditingPdf(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{chapter.customNotesPdfUrl ? 'Edit Link' : 'Attach PDF Link'}</span>
              </button>
            )}
          </div>
        </div>

        {editingPdf && (
          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label
              htmlFor="custom-pdf-url-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Google Drive / Public PDF URL (https://)
            </label>
            <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
              <input
                id="custom-pdf-url-input"
                type="url"
                value={pdfInput}
                onChange={(e) => {
                  setPdfInput(e.target.value);
                  setPdfError('');
                }}
                placeholder="https://drive.google.com/file/d/..."
                className="h-10 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSavePdfUrl}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-700 px-4 text-xs font-semibold text-white hover:bg-indigo-800 dark:bg-indigo-600"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Link</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPdfInput(chapter.customNotesPdfUrl || '');
                    setPdfError('');
                    setEditingPdf(false);
                  }}
                  className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </div>
            {pdfError && (
              <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-400">
                {pdfError}
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
