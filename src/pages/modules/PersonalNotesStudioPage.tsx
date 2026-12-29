import { useEffect, useState } from 'react';
import {
  Bold,
  Columns2,
  Download,
  List,
  Printer,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ChapterData, StudentNoteRecord } from '../../types/study';
import { XP_REWARDS } from '../../lib/gamification';

interface PersonalNotesStudioPageProps {
  chapter: ChapterData;
  noteRecord?: StudentNoteRecord;
  onSaveNote: (chapterId: string, content: string) => void;
}

export function PersonalNotesStudioPage({
  chapter,
  noteRecord,
  onSaveNote,
}: PersonalNotesStudioPageProps) {
  const [flashMode, setFlashMode] = useState(true);
  const [draft, setDraft] = useState(noteRecord?.content ?? '');
  const [savedLabel, setSavedLabel] = useState('');

  useEffect(() => {
    setDraft(noteRecord?.content ?? '');
  }, [chapter.id, noteRecord?.content]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (draft !== (noteRecord?.content ?? '')) {
        onSaveNote(chapter.id, draft);
        setSavedLabel(
          `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        );
      }
    }, 350);
    return () => clearTimeout(t);
  }, [draft, chapter.id, noteRecord?.content, onSaveNote]);

  function insertSnippet(snippet: string) {
    setDraft((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  }

  function handleExportTxt() {
    const header = `Toppers Desk Flash Revision Sheet\nClass ${chapter.classLevel} · ${chapter.subjectName}\nChapter: ${chapter.title}\n\n`;
    const brief = `=== 2-MINUTE EXAM MORNING BRIEF ===\n${chapter.briefSummary.bullets
      .map((b) => `- ${b}`)
      .join('\n')}\n\n=== FORMULAS / KEY FACTS ===\n${chapter.briefSummary.formulasOrDates
      .map((f) => `${f.label}: ${f.expression} (${f.note})`)
      .join('\n')}\n\n`;
    const personal = `=== MY PERSONAL NOTES ===\n${draft || '(No notes yet.)'}\n`;
    const blob = new Blob([header + brief + personal], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${chapter.id}-personal-notes.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6">
      <header className="no-print flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
            Page 4D · Personal Notes &amp; Flash Revision Studio · +{XP_REWARDS.saveNotes} XP on first save
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            {chapter.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Auto-saved local notepad with side-by-side Flash Revision comparing your notes against the 2-Minute Brief.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFlashMode((v) => !v)}
            aria-pressed={flashMode}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
              flashMode
                ? 'border-indigo-700 bg-indigo-700 text-white dark:bg-indigo-600'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
            }`}
          >
            <Columns2 className="h-4 w-4" aria-hidden="true" />
            <span>{flashMode ? 'Side-by-Side Flash Mode: ON' : 'Enable Flash Revision Mode'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportTxt}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export</span>
          </button>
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

      <div className={`mt-6 grid gap-6 ${flashMode ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
        {/* Distraction-Free Personal Notes Editor */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                My Personal Notes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Auto-saved locally &amp; synced to your Revision Vault
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {savedLabel || (noteRecord?.updatedAt ? 'Saved' : 'Ready')}
            </span>
          </div>

          <div className="no-print mt-4 flex flex-wrap items-center gap-1.5 border-y border-slate-100 py-2.5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => insertSnippet('- ')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bullet</span>
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('**Important:** ')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <Bold className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Highlight</span>
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('Formula / Date: ')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Formula</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (draft.trim()) {
                  setDraft('');
                  onSaveNote(chapter.id, '');
                  setSavedLabel('Cleared');
                }
              }}
              className="ml-auto inline-flex min-h-[34px] items-center gap-1 rounded-md px-2.5 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <label htmlFor="personal-studio-textarea" className="sr-only">
            Personal notes editor
          </label>
          <textarea
            id="personal-studio-textarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write your own shortcuts, mnemonics, tricky derivation steps, or teacher exam hints here…"
            className="mt-4 min-h-[420px] w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          />

          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">{draft.length} characters</span>
            <span>Auto-saved to this device</span>
          </div>
        </section>

        {/* Side-by-Side Brief Summary Reference */}
        {flashMode && (
          <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                2-Minute Brief Reference
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compare your notes side-by-side before entering the exam hall.
              </p>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {chapter.briefSummary.bullets.map((b, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-indigo-700 tabular-nums dark:text-indigo-400">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            {chapter.briefSummary.formulasOrDates.length > 0 && (
              <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Formula &amp; Key Fact Sheet
                </h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <th className="py-2 pr-3 font-medium">Concept</th>
                        <th className="py-2 pr-3 font-medium">Formula / Fact</th>
                        <th className="py-2 font-medium">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {chapter.briefSummary.formulasOrDates.map((item) => (
                        <tr key={item.label}>
                          <td className="py-2.5 pr-3 font-medium text-slate-800 dark:text-slate-200">
                            {item.label}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-indigo-800 dark:text-indigo-300">
                            {item.expression}
                          </td>
                          <td className="py-2.5 text-slate-500 dark:text-slate-400">
                            {item.note}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {chapter.briefSummary.examTips.length > 0 && (
              <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/25">
                <h3 className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  High-Scoring Exam Reminders
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-950/90 dark:text-amber-100/90">
                  {chapter.briefSummary.examTips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
