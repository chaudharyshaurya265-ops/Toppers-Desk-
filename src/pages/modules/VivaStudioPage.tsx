import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Mic,
  MicOff,
  RotateCw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AppRoute,
  ChapterData,
  StudentProfile,
  VivaEvaluation,
  VivaQuestion,
} from '../../types/study';
import { XP_REWARDS } from '../../lib/gamification';
import {
  createRecognition,
  getSpeechErrorMessage,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
  type SpeechRecognitionLike,
} from '../../lib/speech';
import { postAiJson } from '../../lib/aiClient';

interface VivaStudioPageProps {
  chapter: ChapterData;
  studentProfile?: StudentProfile | null;
  onNavigate?: (route: AppRoute) => void;
  onVivaPassed?: (chapterTitle: string, score: number) => void;
}

const WAVE_BARS = [24, 48, 72, 92, 60, 100, 76, 44, 88, 56, 36, 68, 84, 52, 28];

export function VivaStudioPage({
  chapter,
  studentProfile,
  onNavigate,
  onVivaPassed,
}: VivaStudioPageProps) {
  const [question, setQuestion] = useState<VivaQuestion>(chapter.vivaStarter);
  const [history, setHistory] = useState<string[]>([chapter.vivaStarter.question]);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingQ, setIsLoadingQ] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<VivaEvaluation | null>(null);
  const [speechError, setSpeechError] = useState('');
  const [apiError, setApiError] = useState('');
  const [showHint, setShowHint] = useState(false);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const micSupported = isSpeechRecognitionSupported();
  const ttsSupported = isSpeechSynthesisSupported();

  useEffect(() => {
    stopListening();
    stopSpeaking();
    setQuestion(chapter.vivaStarter);
    setHistory([chapter.vivaStarter.question]);
    setTranscript('');
    setInterimText('');
    setEvaluation(null);
    setSpeechError('');
    setApiError('');
    setShowHint(false);
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [chapter.id, chapter.vivaStarter]);

  function stopListening() {
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // Ignore
      }
      recRef.current = null;
    }
    setIsListening(false);
    setInterimText('');
  }

  function handleSpeak(text = question.spokenPrompt || question.question) {
    if (!ttsSupported) {
      setSpeechError('Voice playback is unavailable in this browser.');
      return;
    }
    setSpeechError('');
    speakText(text, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  }

  function handleStartMic() {
    setSpeechError('');
    stopSpeaking();
    setIsSpeaking(false);

    if (!micSupported) {
      setSpeechError(
        'Voice input is unavailable in this browser. Use Chrome/Edge or type your answer below.',
      );
      return;
    }

    const rec = createRecognition('en-IN');
    if (!rec) {
      setSpeechError('Unable to start speech recognition.');
      return;
    }

    const baseTranscript = transcript.trim();
    rec.onresult = (event) => {
      const finals: string[] = [];
      let live = '';
      for (let i = 0; i < event.results.length; i++) {
        const t = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finals.push(t.trim());
        } else {
          live += t;
        }
      }
      const combined = [baseTranscript, finals.join(' ')].filter(Boolean).join(' ').trim();
      setTranscript(combined);
      setInterimText(live);
    };

    rec.onerror = (ev) => {
      setSpeechError(getSpeechErrorMessage(ev.error));
      setIsListening(false);
      setInterimText('');
    };

    rec.onend = () => {
      setIsListening(false);
      setInterimText('');
    };

    try {
      recRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setSpeechError('Could not access microphone. Allow permission or type below.');
      setIsListening(false);
    }
  }

  async function handleEvaluate() {
    const answer = `${transcript} ${interimText}`.trim();
    if (!answer) {
      setApiError('Please speak or type your answer first.');
      return;
    }
    stopListening();
    setApiError('');
    setIsEvaluating(true);
    try {
      const data = await postAiJson<VivaEvaluation>(
        '/api/ai/viva-evaluate',
        {
          classLevel: `Class ${chapter.classLevel}`,
          subject: chapter.subjectName,
          chapter: chapter.title,
          question: question.question,
          answer,
          expectedKeywords: question.expectedKeywords,
          studentName: studentProfile?.name || '',
          studentAge: studentProfile?.age,
        },
        'Could not evaluate answer.',
      );
      setEvaluation(data);
      if (typeof data.score === 'number' && data.score >= 2.5) {
        onVivaPassed?.(chapter.title, data.score);
      }
      if (ttsSupported && data.spokenFeedback) {
        handleSpeak(data.spokenFeedback);
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setIsEvaluating(false);
    }
  }

  async function handleNextQuestion() {
    stopListening();
    stopSpeaking();
    setIsSpeaking(false);
    setApiError('');
    setSpeechError('');
    setEvaluation(null);
    setTranscript('');
    setInterimText('');
    setShowHint(false);
    setIsLoadingQ(true);

    try {
      const data = await postAiJson<VivaQuestion>(
        '/api/ai/viva-question',
        {
          classLevel: `Class ${chapter.classLevel}`,
          subject: chapter.subjectName,
          chapter: chapter.title,
          previousQuestions: history,
          studentName: studentProfile?.name || '',
          studentAge: studentProfile?.age,
        },
        'Could not fetch next question.',
      );
      setQuestion(data);
      setHistory((prev) => [...prev.slice(-7), data.question]);
      if (ttsSupported) {
        handleSpeak(data.spokenPrompt || data.question);
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Could not fetch question.');
    } finally {
      setIsLoadingQ(false);
    }
  }

  const displayedAnswer = interimText
    ? `${transcript} ${interimText}`.trim()
    : transcript;

  const waveActive = isListening || isSpeaking;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-28 pt-8 sm:px-6">
      {/* Page 4F Mode Switcher: CBT Mock Test <-> AI Oral Viva */}
      {onNavigate && (
        <div className="mb-6 flex justify-center">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'module',
                  classId: chapter.classLevel,
                  subjectId: chapter.subjectKey,
                  chapterId: chapter.id,
                  module: 'mock',
                })
              }
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-xs font-semibold text-slate-600 transition-colors hover:text-indigo-700 dark:text-slate-300 dark:hover:text-indigo-300"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Written CBT Mock (+{XP_REWARDS.completeMock} XP)</span>
            </button>
            <span className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-xs">
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>AI Oral Viva Studio (+{XP_REWARDS.passViva} XP)</span>
            </span>
          </div>
        </div>
      )}

      {/* Studio Stage */}
      <section className="overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 p-6 sm:p-10 text-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-sky-400">
              Page 4F · Exam Arena (AI Oral Viva Voice Studio)
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {chapter.title} · {question.topic} · {question.marks} Marks
            </p>
          </div>
          <button
            type="button"
            onClick={handleNextQuestion}
            disabled={isLoadingQ}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-50"
          >
            {isLoadingQ ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RotateCw className="h-3.5 w-3.5" />
            )}
            <span>Next Viva Question</span>
          </button>
        </div>

        {/* Animated AI Audio Waveform Visualizer */}
        <div
          aria-live="polite"
          className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-8"
        >
          <div className="flex h-16 items-center gap-1.5" aria-hidden="true">
            {WAVE_BARS.map((height, idx) => (
              <span
                key={idx}
                className={`w-1.5 rounded-full transition-all duration-200 ${
                  isListening
                    ? 'bg-emerald-400 animate-pulse'
                    : isSpeaking
                      ? 'bg-sky-400 animate-pulse'
                      : 'bg-slate-600/70'
                }`}
                style={{
                  height: waveActive ? `${Math.max(20, height)}%` : '22%',
                  animationDelay: `${idx * 65}ms`,
                  animationDuration: isListening ? '700ms' : '900ms',
                }}
              />
            ))}
          </div>
          <div className="mt-3 text-xs font-medium text-slate-300">
            {isListening
              ? 'Listening to your answer…'
              : isSpeaking
                ? 'AI Examiner speaking aloud…'
                : isEvaluating
                  ? 'AI is thinking… Evaluating against NCERT concepts'
                  : isLoadingQ
                    ? 'AI is thinking… Preparing your next oral question'
                    : 'Ready — listen to the question or tap the mic to answer'}
          </div>
        </div>

        {/* Examiner Question */}
        <h1 className="mt-7 text-center text-xl font-bold leading-snug sm:text-2xl">
          {isLoadingQ ? 'Preparing your next NCERT oral question…' : question.question}
        </h1>

        {/* Controls: Play Question + Pulsing Mic + Hint */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {isSpeaking ? (
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setIsSpeaking(false);
              }}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <VolumeX className="h-4 w-4" />
              <span>Stop Voice</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSpeak()}
              disabled={isLoadingQ}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <Volume2 className="h-4 w-4" />
              <span>Speak Question Aloud</span>
            </button>
          )}

          {isListening ? (
            <button
              type="button"
              onClick={stopListening}
              className="relative inline-flex min-h-[54px] items-center gap-2.5 rounded-full bg-rose-600 px-7 text-sm font-semibold text-white shadow-lg shadow-rose-600/40 animate-pulse"
            >
              <Square className="h-4 w-4 fill-white" />
              <span>Stop Speaking</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStartMic}
              className="inline-flex min-h-[54px] items-center gap-2.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 px-7 text-sm font-semibold text-white shadow-lg shadow-blue-600/35 transition-transform hover:scale-[1.03]"
            >
              {micSupported ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
              <span>Tap Mic to Speak Answer</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex min-h-[48px] items-center rounded-xl border border-white/15 px-4 text-xs font-semibold text-slate-300 hover:bg-white/10"
          >
            {showHint ? 'Hide Hint' : 'Hint'}
          </button>
        </div>

        {showHint && (
          <p className="mx-auto mt-4 max-w-xl rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-2.5 text-center text-xs text-amber-200">
            Hint: {question.hint}
          </p>
        )}

        {speechError && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{speechError}</span>
          </div>
        )}

        {apiError && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}
      </section>

      {/* Answer Box & Submit */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <label
          htmlFor="viva-studio-answer"
          className="text-sm font-bold text-slate-900 dark:text-slate-100"
        >
          Live Transcript / Text Input Fallback
        </label>
        <textarea
          id="viva-studio-answer"
          value={displayedAnswer}
          onChange={(e) => {
            setInterimText('');
            setTranscript(e.target.value);
          }}
          placeholder="Your spoken response appears here live. You can also type directly if you are in a quiet space…"
          className="mt-3 min-h-[120px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setTranscript('');
              setInterimText('');
              setEvaluation(null);
            }}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={handleEvaluate}
            disabled={isEvaluating || !displayedAnswer.trim()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 dark:bg-blue-600"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>AI is thinking…</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Submit for AI Grading</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Evaluation Scorecard */}
      {evaluation && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Examiner Verdict</div>
              <div className="mt-0.5 flex items-baseline gap-2.5">
                <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                  {evaluation.score} / {evaluation.maxMarks}
                </span>
                <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">
                  {evaluation.verdict}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                handleSpeak(
                  `${evaluation.spokenFeedback} Ideal board answer: ${evaluation.idealAnswer}`,
                )
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Read Ideal Answer Aloud</span>
            </button>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {evaluation.feedback}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/25">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> Strengths
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-emerald-950/90 dark:text-emerald-100/90">
                {evaluation.strengths.length > 0 ? (
                  evaluation.strengths.map((s) => <li key={s}>{s}</li>)
                ) : (
                  <li>Good attempt — add the NCERT keywords noted on the right.</li>
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/25">
              <h3 className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                Missing NCERT Keywords &amp; Corrections
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-950/90 dark:text-amber-100/90">
                {evaluation.missingKeywords.map((kw) => (
                  <li key={kw}>Missing keyword: {kw}</li>
                ))}
                {evaluation.mistakes.map((m) => (
                  <li key={m}>{m}</li>
                ))}
                {evaluation.missingKeywords.length === 0 &&
                  evaluation.mistakes.length === 0 && (
                    <li>All core NCERT concepts covered accurately.</li>
                  )}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              Ideal Board-Exam Answer
            </div>
            <p className="mt-1.5 font-serif text-sm leading-relaxed text-slate-900 dark:text-slate-100">
              {evaluation.idealAnswer}
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
