import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  GraduationCap,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { ClassLevel, StudentProfile } from '../types/study';

interface OnboardingModalProps {
  open: boolean;
  mode: 'onboarding' | 'edit';
  initialProfile: StudentProfile | null;
  onSave: (profile: StudentProfile) => void;
  onClose?: () => void;
}

const CLASS_OPTIONS: Array<{
  level: ClassLevel;
  title: string;
  tagline: string;
  subjects: string;
  accent: string;
  activeRing: string;
  iconBg: string;
  Icon: typeof BookOpen;
}> = [
  {
    level: '9',
    title: 'Class 9',
    tagline: 'Foundation Builder',
    subjects: '70 Chapters · Ganita Manjari, Exploration, SST, Eng & Hindi',
    accent: 'from-sky-500/15 to-blue-500/10 dark:from-sky-500/20 dark:to-blue-500/15',
    activeRing: 'border-sky-500 ring-2 ring-sky-500/35 shadow-lg shadow-sky-500/15',
    iconBg: 'bg-sky-600 text-white',
    Icon: Compass,
  },
  {
    level: '10',
    title: 'Class 10',
    tagline: 'Board Exam Powerhouse',
    subjects: '10-Year PYQs · Topper Notes · Oral Viva',
    accent: 'from-indigo-500/15 to-violet-500/10 dark:from-indigo-500/25 dark:to-violet-500/15',
    activeRing: 'border-indigo-500 ring-2 ring-indigo-500/40 shadow-lg shadow-indigo-500/20',
    iconBg: 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white',
    Icon: Trophy,
  },
  {
    level: '12',
    title: 'Class 12',
    tagline: 'Senior Secondary Mastery',
    subjects: 'Physics, Chemistry, Maths, Bio, English & Hindi',
    accent: 'from-fuchsia-500/12 to-indigo-500/10 dark:from-fuchsia-500/20 dark:to-indigo-500/15',
    activeRing: 'border-fuchsia-500 ring-2 ring-fuchsia-500/35 shadow-lg shadow-fuchsia-500/15',
    iconBg: 'bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white',
    Icon: GraduationCap,
  },
];

export function OnboardingModal({
  open,
  mode,
  initialProfile,
  onSave,
  onClose,
}: OnboardingModalProps) {
  const [name, setName] = useState(initialProfile?.name || '');
  const [age, setAge] = useState(initialProfile?.age ? String(initialProfile.age) : '15');
  const [classLevel, setClassLevel] = useState<ClassLevel>(initialProfile?.classLevel || '10');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(initialProfile?.name || '');
      setAge(initialProfile?.age ? String(initialProfile.age) : '15');
      setClassLevel(initialProfile?.classLevel || '10');
      setError('');
    }
  }, [open, initialProfile]);

  if (!open) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const parsedAge = Number(age);

    if (!cleanName) {
      setError('Please enter your first or full name so we can personalize your study hub.');
      return;
    }
    if (!Number.isFinite(parsedAge) || parsedAge < 10 || parsedAge > 25) {
      setError('Please enter an age between 10 and 25.');
      return;
    }

    onSave({
      name: cleanName.slice(0, 60),
      age: Math.round(parsedAge),
      classLevel,
      createdAt: initialProfile?.createdAt || new Date().toISOString(),
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
    >
      {/* Vibrant Animated Mesh Backdrop */}
      <div className="fixed inset-0 bg-slate-950/55 backdrop-blur-md">
        <div
          aria-hidden="true"
          className="animate-float-orb pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-blue-500/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-float-orb-slow pointer-events-none absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-violet-500/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-float-orb pointer-events-none absolute right-10 top-1/3 h-72 w-72 rounded-full bg-sky-400/25 blur-3xl"
        />
      </div>

      {/* Glassmorphic Card */}
      <div className="relative z-10 my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-white/40 bg-white/92 p-6 shadow-2xl backdrop-blur-2xl sm:p-9 dark:border-slate-700/70 dark:bg-slate-900/90">
        {mode === 'edit' && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile editor"
            className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white/80 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wide text-indigo-700 dark:text-indigo-400">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white shadow-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>
            {mode === 'onboarding' ? 'Welcome to Toppers Desk · CBSE AI Study Hub' : 'Student Profile & Class Switcher'}
          </span>
        </div>

        <h2
          id="onboarding-title"
          className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50"
        >
          {mode === 'onboarding' ? (
            <>
              Let&apos;s personalize your{' '}
              <span className="bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-blue-400 dark:via-indigo-300 dark:to-violet-300">
                Topper Study Workspace
              </span>
            </>
          ) : (
            'Update Your Student Profile'
          )}
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          {mode === 'onboarding'
            ? 'We tailor your AI Doubt Tutor, Oral Viva tone, and dashboard roadmap to your exact class and age.'
            : 'Switch classes anytime or update how your AI Tutor greets and guides you.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-6">
          {/* Name & Age Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-8">
              <label
                htmlFor="student-name-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Full Name
              </label>
              <input
                id="student-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="e.g., Aarav"
                maxLength={60}
                autoFocus={mode === 'onboarding'}
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white/95 px-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/15 dark:border-slate-700 dark:bg-slate-950/90 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="student-age-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Age
              </label>
              <input
                id="student-age-input"
                type="number"
                min={10}
                max={25}
                value={age}
                onChange={(e) => {
                  setAge(e.target.value);
                  setError('');
                }}
                placeholder="15"
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white/95 px-4 text-sm font-medium tabular-nums text-slate-900 placeholder:text-slate-400 transition-all focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/15 dark:border-slate-700 dark:bg-slate-950/90 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Interactive Class Cards */}
          <div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Select Your Class
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {CLASS_OPTIONS.map(({ level, title, tagline, subjects, accent, activeRing, iconBg, Icon }) => {
                const selected = classLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setClassLevel(level)}
                    className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br p-4 text-left transition-all duration-200 hover:-translate-y-0.5 ${accent} ${
                      selected
                        ? activeRing
                        : 'border-slate-200/90 hover:border-indigo-300 dark:border-slate-700/80 dark:hover:border-indigo-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-sm ${iconBg}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {selected && (
                        <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                          Selected
                        </span>
                      )}
                    </div>
                    <div className="mt-4">
                      <div className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                        {title}
                      </div>
                      <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                        {tagline}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                        {subjects}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Saved privately on this device · No password needed
            </span>
            <button
              type="submit"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:scale-[1.02] hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <span>
                {mode === 'onboarding' ? 'Start My Topper Journey' : 'Save & Open Class'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
