import type {
  ChapterStatus,
  ClassLevel,
  MockResultRecord,
  StudentNoteRecord,
  StudentProfile,
  StudyStreak,
} from '../types/study';

const KEYS = {
  theme: 'boarddesk-theme',
  classLevel: 'boarddesk-class',
  statuses: 'boarddesk-chapter-statuses',
  notes: 'boarddesk-chapter-notes',
  mockResults: 'boarddesk-mock-results',
  profile: 'boarddesk-student-profile',
  streak: 'boarddesk-study-streak',
  seeded: 'boarddesk-seeded-v1',
};

function safeGet<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSet(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const raw = window.localStorage.getItem(KEYS.theme);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore
  }
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

export function loadClassLevel(): ClassLevel {
  const val = safeGet<string>(KEYS.classLevel, '10');
  if (val === '9' || val === '10' || val === '12') return val;
  return '10';
}

export function saveClassLevel(level: ClassLevel): void {
  safeSet(KEYS.classLevel, level);
}

export function loadChapterStatuses(): Record<string, ChapterStatus> {
  const existing = safeGet<Record<string, ChapterStatus> | null>(KEYS.statuses, null);
  const alreadySeeded = safeGet<boolean>(KEYS.seeded, false);
  if (existing && alreadySeeded) return existing;

  // Seed realistic revision bookmarks on first load so "Continue Revising" is immediately testable
  const seeded: Record<string, ChapterStatus> = {
    's10-9': 'needs-revision',
    'm10-8': 'needs-revision',
    '12-physics-ray-optics': 'needs-revision',
    's10-1': 'learned',
    ...(existing || {}),
  };
  safeSet(KEYS.statuses, seeded);
  safeSet(KEYS.seeded, true);
  return seeded;
}

export function saveChapterStatuses(statuses: Record<string, ChapterStatus>): void {
  safeSet(KEYS.statuses, statuses);
}

export function loadChapterNotes(): Record<string, StudentNoteRecord> {
  const existing = safeGet<Record<string, StudentNoteRecord> | null>(KEYS.notes, null);
  if (existing) return existing;

  const starterNotes: Record<string, StudentNoteRecord> = {
    's10-9': {
      content:
        'Key exam reminders:\n- Always keep object distance u negative in sign convention.\n- Mirror formula: 1/f = 1/v + 1/u (plus sign)\n- Lens formula: 1/f = 1/v - 1/u (minus sign)\n- Practice concave mirror ray diagram when object is between F and P (virtual, erect, magnified image).',
      updatedAt: new Date().toISOString(),
    },
  };
  safeSet(KEYS.notes, starterNotes);
  return starterNotes;
}

export function saveChapterNotes(notes: Record<string, StudentNoteRecord>): void {
  safeSet(KEYS.notes, notes);
}

export function loadMockResults(): Record<string, MockResultRecord> {
  return safeGet<Record<string, MockResultRecord>>(KEYS.mockResults, {});
}

export function saveMockResults(results: Record<string, MockResultRecord>): void {
  safeSet(KEYS.mockResults, results);
}

export function loadStudentProfile(): StudentProfile | null {
  const raw = safeGet<StudentProfile | null>(KEYS.profile, null);
  if (!raw || typeof raw.name !== 'string' || !raw.name.trim()) return null;
  if (raw.classLevel !== '9' && raw.classLevel !== '10' && raw.classLevel !== '12') return null;
  return {
    name: raw.name.trim().slice(0, 60),
    age: Number.isFinite(raw.age) ? Math.min(Math.max(Math.round(raw.age), 10), 25) : 15,
    classLevel: raw.classLevel,
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

export function saveStudentProfile(profile: StudentProfile): void {
  safeSet(KEYS.profile, profile);
  safeSet(KEYS.classLevel, profile.classLevel);
}

function getLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function updateAndLoadStreak(): StudyStreak {
  const today = new Date();
  const todayKey = getLocalDayKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayKey = getLocalDayKey(yesterday);

  const existing = safeGet<StudyStreak | null>(KEYS.streak, null);
  if (!existing || !existing.lastActiveDate) {
    const fresh: StudyStreak = { count: 1, lastActiveDate: todayKey };
    safeSet(KEYS.streak, fresh);
    return fresh;
  }

  if (existing.lastActiveDate === todayKey) {
    return existing;
  }

  const nextCount = existing.lastActiveDate === yesterdayKey ? existing.count + 1 : 1;
  const updated: StudyStreak = { count: nextCount, lastActiveDate: todayKey };
  safeSet(KEYS.streak, updated);
  return updated;
}
