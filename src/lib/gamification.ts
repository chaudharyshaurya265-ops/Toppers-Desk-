import type { GamificationState, SubjectKey } from '../types/study';

const GAMIFICATION_KEY = 'boarddesk-gamification-v1';

export const XP_REWARDS = {
  masterChapter: 50,
  completeMock: 100,
  passViva: 150,
  saveNotes: 30,
  dailyWarmup: 40,
} as const;

export interface RankTier {
  level: number;
  title: string;
  minXp: number;
  nextXp: number;
  badgeGradient: string;
}

export const RANK_TIERS: RankTier[] = [
  { level: 1, title: 'Curious Learner', minXp: 0, nextXp: 150, badgeGradient: 'from-slate-600 to-blue-600' },
  { level: 2, title: 'Focused Scholar', minXp: 150, nextXp: 350, badgeGradient: 'from-sky-500 to-blue-600' },
  { level: 3, title: 'Concept Explorer', minXp: 350, nextXp: 600, badgeGradient: 'from-blue-600 to-indigo-600' },
  { level: 4, title: 'Syllabus Sprinter', minXp: 600, nextXp: 900, badgeGradient: 'from-indigo-600 to-violet-600' },
  { level: 5, title: 'Board Topper', minXp: 900, nextXp: 1300, badgeGradient: 'from-emerald-500 to-teal-600' },
  { level: 6, title: 'Distinction Ace', minXp: 1300, nextXp: 1800, badgeGradient: 'from-teal-500 to-blue-600' },
  { level: 7, title: 'Subject Virtuoso', minXp: 1800, nextXp: 2400, badgeGradient: 'from-amber-500 to-orange-600' },
  { level: 8, title: 'Merit Scholar', minXp: 2400, nextXp: 3100, badgeGradient: 'from-orange-500 to-rose-600' },
  { level: 9, title: 'National Ranker', minXp: 3100, nextXp: 4000, badgeGradient: 'from-violet-600 to-fuchsia-600' },
  { level: 10, title: 'Grandmaster', minXp: 4000, nextXp: 5000, badgeGradient: 'from-amber-400 via-fuchsia-500 to-indigo-600' },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadGamification(): GamificationState {
  if (typeof window === 'undefined') {
    return {
      xp: 0,
      awardedChapterMaster: [],
      awardedNoteSaves: [],
      lastWarmupDate: '',
    };
  }
  try {
    const raw = window.localStorage.getItem(GAMIFICATION_KEY);
    if (!raw) {
      return {
        xp: 0,
        awardedChapterMaster: [],
        awardedNoteSaves: [],
        lastWarmupDate: '',
      };
    }
    const parsed = JSON.parse(raw) as Partial<GamificationState>;
    return {
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, Math.round(parsed.xp)) : 0,
      awardedChapterMaster: Array.isArray(parsed.awardedChapterMaster) ? parsed.awardedChapterMaster : [],
      awardedNoteSaves: Array.isArray(parsed.awardedNoteSaves) ? parsed.awardedNoteSaves : [],
      lastWarmupDate: typeof parsed.lastWarmupDate === 'string' ? parsed.lastWarmupDate : '',
      warmupCompletedScore:
        typeof parsed.warmupCompletedScore === 'number' ? parsed.warmupCompletedScore : undefined,
    };
  } catch {
    return {
      xp: 0,
      awardedChapterMaster: [],
      awardedNoteSaves: [],
      lastWarmupDate: '',
    };
  }
}

export function saveGamification(state: GamificationState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GAMIFICATION_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getRankForXp(xp: number): {
  current: RankTier;
  next: RankTier | null;
  progressPct: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
} {
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i].minXp) idx = i;
  }
  const current = RANK_TIERS[idx];
  const next = idx < RANK_TIERS.length - 1 ? RANK_TIERS[idx + 1] : null;
  if (!next) {
    return {
      current,
      next: null,
      progressPct: 100,
      xpIntoLevel: xp - current.minXp,
      xpNeededForNext: 0,
    };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const xpIntoLevel = Math.max(0, xp - current.minXp);
  const progressPct = Math.min(100, Math.round((xpIntoLevel / span) * 100));
  return {
    current,
    next,
    progressPct,
    xpIntoLevel,
    xpNeededForNext: Math.max(0, next.minXp - xp),
  };
}

export function getSubjectAccent(subjectKey: SubjectKey): {
  borderHover: string;
  barGradient: string;
  iconBg: string;
  textAccent: string;
  tintCard: string;
  ringColor: string;
} {
  switch (subjectKey) {
    case 'mathematics':
      return {
        borderHover: 'hover:border-blue-400 dark:hover:border-blue-600',
        barGradient: 'from-blue-600 to-sky-500',
        iconBg: 'bg-blue-600 text-white',
        textAccent: 'text-blue-700 dark:text-blue-400',
        tintCard: 'bg-blue-50/70 dark:bg-blue-950/35 border-blue-200/80 dark:border-blue-900/60',
        ringColor: 'focus-visible:ring-blue-500',
      };
    case 'science':
    case 'physics':
    case 'chemistry':
    case 'biology':
      return {
        borderHover: 'hover:border-emerald-400 dark:hover:border-emerald-600',
        barGradient: 'from-emerald-600 to-teal-500',
        iconBg: 'bg-emerald-600 text-white',
        textAccent: 'text-emerald-700 dark:text-emerald-400',
        tintCard: 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-900/60',
        ringColor: 'focus-visible:ring-emerald-500',
      };
    case 'social-science':
      return {
        borderHover: 'hover:border-amber-400 dark:hover:border-amber-600',
        barGradient: 'from-amber-500 to-orange-500',
        iconBg: 'bg-amber-600 text-white',
        textAccent: 'text-amber-700 dark:text-amber-400',
        tintCard: 'bg-amber-50/70 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-900/60',
        ringColor: 'focus-visible:ring-amber-500',
      };
    case 'english':
    case 'hindi':
      return {
        borderHover: 'hover:border-purple-400 dark:hover:border-purple-600',
        barGradient: 'from-purple-600 to-fuchsia-500',
        iconBg: 'bg-purple-600 text-white',
        textAccent: 'text-purple-700 dark:text-purple-400',
        tintCard: 'bg-purple-50/70 dark:bg-purple-950/35 border-purple-200/80 dark:border-purple-900/60',
        ringColor: 'focus-visible:ring-purple-500',
      };
  }
}
