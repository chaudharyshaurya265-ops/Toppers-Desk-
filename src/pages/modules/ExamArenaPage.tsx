import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  AppRoute,
  ChapterData,
  MockQuestion,
  MockResultRecord,
} from '../../types/study';
import { XP_REWARDS } from '../../lib/gamification';
import { postAiJson } from '../../lib/aiClient';

interface ExamArenaPageProps {
  chapter: ChapterData;
  lastResult?: MockResultRecord;
  onSaveResult: (record: MockResultRecord) => void;
  onNavigate?: (route: AppRoute) => void;
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ExamArenaPage({
  chapter,
  lastResult,
  onSaveResult,
  onNavigate,
}: ExamArenaPageProps) {
  const [questions, setQuestions] = useState<MockQuestion[]>(chapter.mockQuestions);
  const [testTitle, setTestTitle] = useState(`${chapter.title} — CBT Board Mock`);
  const [phase, setPhase] = useState<'intro' | 'active' | 'submitted'>('intro');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedReview, setMarkedReview] = useState<Record<string, boolean>>({});
  const [visited, setVisited] = useState<Record<string, boolean>>({});
  const [totalDurationSec, setTotalDurationSec] = useState(chapter.mockQuestions.length * 90);
  const [secondsLeft, setSecondsLeft] = useState(chapter.mockQuestions.length * 90);
  const [difficulty, setDifficulty] = useState<'Standard' | 'Board Level' | 'Challenging'>('Board Level');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    setQuestions(chapter.mockQuestions);
    setTestTitle(`${chapter.title} — CBT Board Mock`);
    setPhase('intro');
    setCurrentIdx(0);
    setAnswers({});
    setMarkedReview({});
    setVisited({});
    const dur = chapter.mockQuestions.length * 90;
    setTotalDurationSec(dur);
    setSecondsLeft(dur);
    setAiError('');
  }, [chapter.id, chapter.mockQuestions, chapter.title]);

  useEffect(() => {
    if (phase !== 'active') return;
    if (secondsLeft <= 0) {
      submitExam();
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, secondsLeft]);

  function startExam(qs: MockQuestion[] = questions) {
    const dur = qs.length * 90;
    setAnswers({});
    setMarkedReview({});
    setVisited({ [qs[0]?.id || '']: true });
    setCurrentIdx(0);
    setTotalDurationSec(dur);
    setSecondsLeft(dur);
    setAiError('');
    setPhase('active');
  }

  function goToQuestion(idx: number) {
    const target = questions[idx];
    if (!target) return;
    setCurrentIdx(idx);
    setVisited((prev) => ({ ...prev, [target.id]: true }));
  }

  function submitExam() {
    let score = 0;
    let totalMarks = 0;
    for (const q of questions) {
      totalMarks += q.marks;
      if (answers[q.id] === q.correctIndex) score += q.marks;
    }
    const accuracy = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    onSaveResult({
      chapterId: chapter.id,
      score,
      totalMarks,
      accuracy,
      completedAt: new Date().toISOString(),
    });
    setPhase('submitted');
  }

  async function handleGenerateFreshAI() {
    setIsGenerating(true);
    setAiError('');
    try {
      const data = await postAiJson<{ title?: string; questions?: MockQuestion[] }>(
        '/api/ai/mock-test',
        {
          classLevel: `Class ${chapter.classLevel}`,
          subject: chapter.subjectName,
          chapter: chapter.title,
          topics: chapter.topics,
          difficulty,
          count: 5,
        },
        'Could not generate a fresh AI test.',
      );
      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('No questions returned. Please try again.');
      }
      setQuestions(data.questions);
      setTestTitle(data.title || `${chapter.title} — Fresh AI CBT Test`);
      startExam(data.questions);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate test right now.');
    } finally {
      setIsGenerating(false);
    }
  }

  const totalMarks = questions.reduce((s, q) => s + q.marks, 0);
  const scoredMarks = questions.reduce(
    (s, q) => (answers[q.id] === q.correctIndex ? s + q.marks : s),
    0,
  );
  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const reviewCount = questions.filter((q) => markedReview[q.id]).length;
  const unvisitedCount = questions.filter(
    (q) => !visited[q.id] && answers[q.id] === undefined && !markedReview[q.id],
  ).length;
  const accuracy = totalMarks > 0 ? Math.round((scoredMarks / totalMarks) * 100) : 0;
  const timeUsedSec = Math.max(0, totalDurationSec - secondsLeft);

  const activeQ = questions[currentIdx];

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6">
      {/* Page 4F Mode Switcher: CBT Mock Test <-> AI Oral Viva */}
      {onNavigate && phase !== 'active' && (
        <div className="mx-auto mb-6 flex max-w-3xl justify-center">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-xs">
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Written CBT Mock (+{XP_REWARDS.completeMock} XP)</span>
            </span>
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'module',
                  classId: chapter.classLevel,
                  subjectId: chapter.subjectKey,
                  chapterId: chapter.id,
                  module: 'viva',
                })
              }
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-xs font-semibold text-slate-600 transition-colors hover:text-indigo-700 dark:text-slate-300 dark:hover:text-indigo-300"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>AI Oral Viva Studio (+{XP_REWARDS.passViva} XP)</span>
            </button>
          </div>
        </div>
      )}

      {/* Intro Screen */}
      {phase === 'intro' && (
        <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
            Page 4F · Exam Arena (Written CBT Mock Test)
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {testTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Simulate a real Computer-Based Test with a live countdown timer, status-coded Question Palette (Answered, Marked for Review, Unvisited), and detailed post-test analytics.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-4 border-y border-slate-100 py-5 text-center dark:border-slate-800">
            <div>
              <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {questions.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Questions</div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {totalMarks}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Max Marks</div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {fmt(questions.length * 90)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Time Limit</div>
            </div>
          </div>

          {lastResult && (
            <p className="mt-4 text-xs text-emerald-700 tabular-nums dark:text-emerald-400">
              Previous best attempt: {lastResult.score}/{lastResult.totalMarks} ({lastResult.accuracy}% accuracy)
            </p>
          )}

          <div className="mt-6">
            <div className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              Select AI paper difficulty:
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['Standard', 'Board Level', 'Challenging'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    difficulty === lvl
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {aiError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => startExam(questions)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Begin CBT Test</span>
            </button>
            <button
              type="button"
              onClick={handleGenerateFreshAI}
              disabled={isGenerating}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>AI is thinking… Building your test</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Generate Fresh AI Test</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Active CBT Arena */}
      {phase === 'active' && activeQ && (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* Question Stage */}
          <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Question <span className="font-mono tabular-nums">{currentIdx + 1}</span> /{' '}
                <span className="font-mono tabular-nums">{questions.length}</span>
                <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                  · {activeQ.questionType} · {activeQ.marks}M
                </span>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums ${
                  secondsLeft < 60
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>{fmt(secondsLeft)}</span>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="text-xs font-medium text-blue-700 dark:text-blue-400">
                Topic: {activeQ.topic}
              </div>
              <h2 className="mt-2 whitespace-pre-line text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl dark:text-slate-50">
                {activeQ.question}
              </h2>

              <div className="mt-6 space-y-3">
                {activeQ.options.map((opt, idx) => {
                  const chosen = answers[activeQ.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [activeQ.id]: idx }))
                      }
                      className={`flex min-h-[52px] w-full items-center gap-3.5 rounded-xl border px-4 py-3 text-left text-sm transition-all ${
                        chosen
                          ? 'border-blue-600 bg-blue-50 font-semibold text-blue-950 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-100'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                          chosen
                            ? 'bg-blue-700 text-white dark:bg-blue-600'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMarkedReview((prev) => ({
                        ...prev,
                        [activeQ.id]: !prev[activeQ.id],
                      }))
                    }
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                      markedReview[activeQ.id]
                        ? 'border-amber-500 bg-amber-500 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{markedReview[activeQ.id] ? 'Marked for Review' : 'Mark for Review'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[activeQ.id];
                        return copy;
                      })
                    }
                    className="min-h-[40px] rounded-lg border border-slate-300 px-3.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => goToQuestion(currentIdx - 1)}
                    className="min-h-[40px] rounded-lg border border-slate-300 px-4 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                  >
                    Previous
                  </button>
                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToQuestion(currentIdx + 1)}
                      className="min-h-[40px] rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
                    >
                      Save &amp; Next
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={submitExam}
                      className="min-h-[40px] rounded-lg bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Submit Test
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Right CBT Question Palette */}
          <aside className="rounded-3xl border border-slate-200 bg-white p-6 lg:sticky lg:top-32 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Question Palette
            </h3>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurr = idx === currentIdx;
                const isRev = Boolean(markedReview[q.id]);
                const isAns = answers[q.id] !== undefined;
                const isVis = Boolean(visited[q.id]);

                let cls = 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400';
                if (isRev) {
                  cls = 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
                } else if (isAns) {
                  cls = 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
                } else if (isVis) {
                  cls = 'border-slate-400 bg-white text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    className={`h-10 rounded-lg border font-mono text-xs font-bold tabular-nums transition-all ${cls} ${
                      isCurr ? 'ring-2 ring-blue-600 ring-offset-1 dark:ring-offset-slate-900' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600 tabular-nums dark:border-slate-800 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Answered</span>
                <strong className="text-emerald-700 dark:text-emerald-400">{answeredCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Marked for Review</span>
                <strong className="text-amber-700 dark:text-amber-400">{reviewCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Unvisited</span>
                <strong>{unvisitedCount}</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={submitExam}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-blue-700 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
            >
              Finish &amp; View Scorecard
            </button>
          </aside>
        </div>
      )}

      {/* Post-Test Analytics Scorecard */}
      {phase === 'submitted' && (
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              CBT Analytics Scorecard · {testTitle}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                  {scoredMarks}/{totalMarks}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Score</div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <div className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {accuracy}%
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy</div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                  {answeredCount}/{questions.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Attempted</div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                  {fmt(timeUsedSec)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Time Used</div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => startExam(questions)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retake This Paper</span>
              </button>
              <button
                type="button"
                onClick={handleGenerateFreshAI}
                disabled={isGenerating}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600"
              >
                {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>Generate Fresh AI Test</span>
              </button>
            </div>
          </section>

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const userAns = answers[q.id];
              const ok = userAns === q.correctIndex;
              return (
                <article
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-slate-500 tabular-nums">
                      Q{idx + 1} · {q.questionType} · {q.marks}M
                    </span>
                    {ok ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                        <XCircle className="h-4 w-4" /> {userAns === undefined ? 'Skipped' : 'Incorrect'}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 whitespace-pre-line text-base font-semibold text-slate-900 dark:text-slate-100">
                    {q.question}
                  </h3>
                  <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-400 font-medium">
                    Correct: ({String.fromCharCode(65 + q.correctIndex)}) {q.options[q.correctIndex]}
                  </p>
                  {userAns !== undefined && !ok && (
                    <p className="mt-1 text-sm text-rose-700 dark:text-rose-400">
                      Your answer: ({String.fromCharCode(65 + userAns)}) {q.options[userAns]}
                    </p>
                  )}
                  <div className="mt-3 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                    <strong>Explanation:</strong> {q.explanation}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </main>
  );
}
