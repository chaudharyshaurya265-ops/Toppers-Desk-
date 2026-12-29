import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  FileText,
  Flame,
  GraduationCap,
  Menu,
  Moon,
  NotebookPen,
  Search,
  Sun,
  Trophy,
  User,
  X,
} from 'lucide-react';
import type { AppRoute, ChapterData, ClassLevel, StudentProfile } from '../types/study';
import { getAllChapters } from '../data/syllabus';
import { getRankForXp } from '../lib/gamification';
import { PWAInstallButton } from './PWAInstallButton';

interface SearchResultItem {
  id: string;
  kind: 'Chapter' | 'Formula' | 'PYQ';
  title: string;
  subtitle: string;
  chapter: ChapterData;
  targetModule?: 'ncert' | 'notes' | 'pyqs';
}

interface AppHeaderProps {
  route: AppRoute;
  theme: 'light' | 'dark';
  studentProfile?: StudentProfile | null;
  streakCount?: number;
  xp?: number;
  onToggleTheme: () => void;
  onNavigate: (route: AppRoute) => void;
  onOpenTutor: () => void;
  onOpenProfile?: () => void;
}

export function AppHeader({
  route,
  theme,
  studentProfile,
  streakCount = 1,
  xp = 0,
  onToggleTheme,
  onNavigate,
  onOpenTutor,
  onOpenProfile,
}: AppHeaderProps) {
  const firstName = studentProfile?.name?.trim().split(/\s+/)[0] || '';
  const initial = firstName ? firstName.charAt(0).toUpperCase() : '';
  const rank = getRankForXp(xp);
  const [query, setQuery] = useState('');
  const [openDropdown, setOpenDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const allChapters = useMemo(() => getAllChapters(), []);

  const searchResults = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchResultItem[] = [];

    for (const ch of allChapters) {
      if (
        ch.title.toLowerCase().includes(q) ||
        ch.subjectName.toLowerCase().includes(q) ||
        `class ${ch.classLevel}`.includes(q) ||
        ch.topics.some((t) => t.toLowerCase().includes(q))
      ) {
        hits.push({
          id: `ch-${ch.id}`,
          kind: 'Chapter',
          title: ch.title,
          subtitle: `Class ${ch.classLevel} · ${ch.subjectName} · ${ch.estimatedWeightage}`,
          chapter: ch,
        });
      }

      for (const f of ch.briefSummary.formulasOrDates) {
        if (
          f.label.toLowerCase().includes(q) ||
          f.expression.toLowerCase().includes(q)
        ) {
          hits.push({
            id: `fm-${ch.id}-${f.label}`,
            kind: 'Formula',
            title: `${f.label}: ${f.expression}`,
            subtitle: `Class ${ch.classLevel} · ${ch.title}`,
            chapter: ch,
            targetModule: 'notes',
          });
        }
      }

      for (const pyq of ch.pyqs) {
        if (pyq.question.toLowerCase().includes(q) || String(pyq.year) === q) {
          hits.push({
            id: `pq-${pyq.id}`,
            kind: 'PYQ',
            title: pyq.question.slice(0, 88) + (pyq.question.length > 88 ? '…' : ''),
            subtitle: `CBSE ${pyq.year} · ${pyq.category} · ${ch.title}`,
            chapter: ch,
            targetModule: 'pyqs',
          });
        }
      }

      if (hits.length >= 10) break;
    }

    return hits.slice(0, 8);
  }, [allChapters, query]);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpenDropdown(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  function jumpToResult(item: SearchResultItem) {
    if (item.targetModule) {
      onNavigate({
        page: 'module',
        classId: item.chapter.classLevel,
        subjectId: item.chapter.subjectKey,
        chapterId: item.chapter.id,
        module: item.targetModule,
      });
    } else {
      onNavigate({
        page: 'chapter',
        classId: item.chapter.classLevel,
        subjectId: item.chapter.subjectKey,
        chapterId: item.chapter.id,
      });
    }
    setQuery('');
    setOpenDropdown(false);
    setMobileMenuOpen(false);
  }

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/88 backdrop-blur-lg dark:border-slate-800/80 dark:bg-slate-950/88">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:gap-5">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate({ page: 'landing' })}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Toppers Desk
          </span>
        </button>

        {/* Zone 2: Desktop Nav Links (concise single-line) */}
        <nav className="hidden items-center gap-4 text-sm font-medium text-slate-600 lg:flex xl:gap-5 dark:text-slate-400">
          {(['9', '10', '12'] as ClassLevel[]).map((lvl) => {
            const active =
              (route.page === 'class' ||
                route.page === 'subject' ||
                route.page === 'chapter' ||
                route.page === 'module') &&
              route.classId === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onNavigate({ page: 'class', classId: lvl })}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
                  active
                    ? 'font-semibold text-blue-700 dark:text-blue-400'
                    : ''
                }`}
              >
                Class {lvl}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'vault' })}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
              route.page === 'vault' ? 'font-semibold text-blue-700 dark:text-blue-400' : ''
            }`}
          >
            Revision Vault
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'sample-papers' })}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
              route.page === 'sample-papers' ? 'font-semibold text-blue-700 dark:text-blue-400' : ''
            }`}
          >
            Sample Papers
          </button>
        </nav>

        {/* Zone 3: Global Search + Streak + Profile Pill + Theme Toggle + Mobile Menu */}
        <div className="flex flex-1 items-center justify-end gap-2 sm:gap-2.5 lg:flex-none">
          <div ref={boxRef} className="relative hidden w-48 sm:block xl:w-60">
            <label htmlFor="global-search" className="sr-only">
              Search any chapter, formula, or PYQ
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="global-search"
              type="text"
              value={query}
              onFocus={() => setOpenDropdown(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenDropdown(true);
              }}
              placeholder="Search chapter, formula, PYQ…"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/90 pl-9 pr-7 text-xs text-slate-900 placeholder:text-slate-400 transition-all focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {openDropdown && query.trim().length > 0 && (
              <div className="absolute right-0 top-11 z-50 w-96 max-w-[90vw] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
                {searchResults.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No chapters, formulas, or PYQs matched “{query}”.
                  </div>
                ) : (
                  <ul className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {searchResults.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => jumpToResult(item)}
                          className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                              {item.kind}
                            </div>
                            <div className="mt-0.5 truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {item.title}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {item.subtitle}
                            </div>
                          </div>
                          <span className="mt-3 shrink-0 text-[11px] font-medium text-slate-400">
                            Open →
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Animated Study Streak Indicator */}
          <div
            title={`${streakCount} day study streak`}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-orange-200/90 bg-gradient-to-r from-amber-50 to-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-700 shadow-xs xl:inline-flex dark:border-orange-900/60 dark:from-orange-950/50 dark:to-amber-950/40 dark:text-orange-300"
          >
            <Flame
              className="h-3.5 w-3.5 shrink-0 text-orange-500 animate-pulse"
              aria-hidden="true"
            />
            <span className="tabular-nums">
              {streakCount} {streakCount === 1 ? 'Day' : 'Days'} Streak
            </span>
          </div>

          {/* Student Profile & XP Pill */}
          {onOpenProfile && (
            <button
              type="button"
              onClick={onOpenProfile}
              title={
                studentProfile
                  ? `${studentProfile.name} · Class ${studentProfile.classLevel} · Lv ${rank.current.level} ${rank.current.title} (${xp} XP)`
                  : 'Set up your student profile'
              }
              className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/95 pl-1.5 pr-3 text-xs font-semibold text-slate-800 shadow-xs transition-all hover:border-indigo-300 hover:bg-indigo-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-600/80 dark:hover:bg-indigo-950/40"
            >
              {studentProfile ? (
                <>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${rank.current.badgeGradient} text-[11px] font-bold text-white shadow-xs`}
                  >
                    {initial}
                  </span>
                  <span className="hidden max-w-[78px] truncate sm:inline">
                    {firstName}
                  </span>
                  <span className="hidden items-center gap-1 rounded-full bg-amber-100/90 px-2 py-0.5 text-[10px] font-bold text-amber-800 md:inline-flex tabular-nums dark:bg-amber-950/70 dark:text-amber-300">
                    <Trophy className="h-2.5 w-2.5" aria-hidden="true" />
                    L{rank.current.level} · {xp} XP
                  </span>
                </>
              ) : (
                <>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="hidden sm:inline">Set Profile</span>
                </>
              )}
            </button>
          )}

          <PWAInstallButton variant="header" />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-4 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="relative mb-4 sm:hidden">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search chapter, formula, PYQ…"
              className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          {query.trim().length > 0 && searchResults.length > 0 && (
            <ul className="mb-4 max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 sm:hidden dark:divide-slate-800 dark:border-slate-800">
              {searchResults.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => jumpToResult(item)}
                    className="block w-full px-3.5 py-2.5 text-left"
                  >
                    <div className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                      {item.kind}
                    </div>
                    <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Mobile Streak & Profile Summary */}
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center gap-2 text-xs font-bold text-orange-700 dark:text-orange-300">
              <Flame className="h-4 w-4 text-orange-500 animate-pulse" aria-hidden="true" />
              <span className="tabular-nums">
                {streakCount} Day Streak
              </span>
            </div>
            {onOpenProfile && (
              <button
                type="button"
                onClick={() => {
                  onOpenProfile();
                  setMobileMenuOpen(false);
                }}
                className="text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
              >
                {studentProfile ? `${firstName} · Class ${studentProfile.classLevel}` : 'Set Profile'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['9', '10', '12'] as ClassLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  onNavigate({ page: 'class', classId: lvl });
                  setMobileMenuOpen(false);
                }}
                className="flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              >
                Class {lvl}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-1">
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'vault' });
                setMobileMenuOpen(false);
              }}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              <NotebookPen className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              <span>My Saved Notes &amp; Revision Vault</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'sample-papers' });
                setMobileMenuOpen(false);
              }}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              <FileText className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              <span>Full-Length CBSE Sample Papers</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenTutor();
                setMobileMenuOpen(false);
              }}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              <BookOpen className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              <span>Ask 24/7 AI Doubt Tutor</span>
            </button>
            <div className="pt-2">
              <PWAInstallButton variant="menu" onAction={() => setMobileMenuOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
