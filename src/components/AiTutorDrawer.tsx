import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquareText,
  Mic,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type {
  ChapterData,
  ClassLevel,
  StudentProfile,
  TutorMessage,
} from '../types/study';
import {
  createRecognition,
  getSpeechErrorMessage,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
  type SpeechRecognitionLike,
} from '../lib/speech';
import { postAiJson } from '../lib/aiClient';

interface AiTutorDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classLevel: ClassLevel;
  activeChapter: ChapterData | null;
  studentProfile?: StudentProfile | null;
}

const QUICK_PROMPTS = [
  'Explain this simply',
  'Give a Hinglish analogy',
  'Write a 3-mark board answer',
  'Common exam mistakes here',
];

export function AiTutorDrawer({
  open,
  onOpenChange,
  classLevel,
  activeChapter,
  studentProfile,
}: AiTutorDrawerProps) {
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: studentProfile?.name
        ? `Namaste ${studentProfile.name}! I am your 24/7 CBSE Class ${studentProfile.classLevel} AI Tutor. Ask any doubt in English or Hinglish, paste a tricky question, or tap the mic to speak.`
        : 'Namaste! I am your 24/7 CBSE AI Tutor. Ask any doubt in English or Hinglish, paste a tricky question, or tap the mic to speak.',
      timestamp: 'Now',
    },
  ]);
  const [input, setInput] = useState('');
  const [languageMode, setLanguageMode] = useState<'auto' | 'english' | 'hinglish'>('auto');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    if (!open) {
      stopListening();
      stopSpeaking();
    }
  }, [open]);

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
  }

  function handleVoiceInput() {
    setError('');
    if (!isSpeechRecognitionSupported()) {
      setError('Voice input is not supported in this browser. Please type your doubt.');
      return;
    }
    if (isListening) {
      stopListening();
      return;
    }
    const rec = createRecognition(languageMode === 'hinglish' ? 'en-IN' : 'en-IN');
    if (!rec) {
      setError('Could not access speech recognition.');
      return;
    }
    rec.continuous = false;
    rec.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0]?.transcript || '';
      }
      setInput(text.trim());
    };
    rec.onerror = (ev) => {
      setError(getSpeechErrorMessage(ev.error));
      setIsListening(false);
    };
    rec.onend = () => setIsListening(false);

    try {
      recRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setError('Microphone permission denied or busy.');
      setIsListening(false);
    }
  }

  async function sendMessage(overrideText?: string) {
    const query = (overrideText ?? input).trim();
    if (!query || isLoading) return;
    stopListening();
    setError('');

    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages.slice(-8), userMsg];
    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput('');
    setIsLoading(true);

    try {
      const data = await postAiJson<{ reply?: string }>(
        '/api/ai/tutor',
        {
          message: query,
          languageMode,
          studentName: studentProfile?.name || '',
          studentAge: studentProfile?.age,
          context: {
            classLevel: `Class ${activeChapter?.classLevel || classLevel}`,
            subject: activeChapter?.subjectName || 'CBSE All Subjects',
            chapter: activeChapter?.title || '',
          },
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, text: m.text })),
        },
        'Could not reach the AI Tutor right now.',
      );

      if (!data.reply || !String(data.reply).trim()) {
        throw new Error('AI Tutor returned an empty reply. Please try asking again.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: String(data.reply),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please retry.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      {/* Floating Trigger Button */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Ask AI Tutor"
          className="no-print fixed bottom-5 right-4 z-40 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/35 transition-all hover:scale-[1.03] hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 sm:bottom-6 sm:right-6 dark:focus-visible:ring-offset-slate-950"
        >
          <MessageSquareText className="h-4 w-4" aria-hidden="true" />
          <span>Ask AI Tutor</span>
        </button>
      )}

      {/* Drawer Overlay */}
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end justify-end bg-slate-950/40 backdrop-blur-[2px] sm:items-stretch"
          onClick={(e) => {
            if (e.target === e.currentTarget) onOpenChange(false);
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="24/7 AI Doubt Solver Tutor"
            className="flex h-[88vh] w-full flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:h-full sm:max-w-md sm:rounded-none sm:border-l dark:border-slate-800 dark:bg-slate-950"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  24/7 AI Doubt Tutor
                </h2>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {activeChapter
                    ? `Class ${activeChapter.classLevel} · ${activeChapter.subjectName} · ${activeChapter.title}`
                    : `Class ${classLevel} · CBSE NCERT Context`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close AI Tutor"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Language Mode Switcher */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Reply style:
              </span>
              <div className="inline-flex rounded-md bg-slate-200/70 p-0.5 dark:bg-slate-800">
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'english', label: 'English' },
                    { id: 'hinglish', label: 'Hinglish' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setLanguageMode(m.id)}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      languageMode === m.id
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages */}
            <div className="study-scroll flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-blue-700 text-white dark:bg-blue-600'
                        : 'border border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-slate-400">
                    <span>{msg.timestamp}</span>
                    {msg.role === 'model' && isSpeechSynthesisSupported() && (
                      <button
                        type="button"
                        onClick={() => speakText(msg.text)}
                        className="inline-flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400"
                      >
                        <Volume2 className="h-3 w-3" aria-hidden="true" />
                        <span>Listen</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-2.5 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-xs font-medium text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/35 dark:text-blue-200"
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>AI is thinking…</span>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Quick Suggestion Chips */}
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-5 pb-2">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => sendMessage(p)}
                  disabled={isLoading}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-end gap-2 border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950"
            >
              <button
                type="button"
                onClick={handleVoiceInput}
                aria-label={isListening ? 'Stop voice input' : 'Speak doubt'}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  isListening
                    ? 'border-rose-500 bg-rose-600 text-white'
                    : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {isListening ? (
                  <Square className="h-4 w-4 fill-white" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>

              <label htmlFor="ai-tutor-input" className="sr-only">
                Ask a doubt in English or Hinglish
              </label>
              <textarea
                id="ai-tutor-input"
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask in English or Hinglish…"
                className="min-h-[44px] max-h-28 flex-1 resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />

              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send doubt"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white transition-colors hover:bg-blue-800 disabled:opacity-45 dark:bg-blue-600"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
