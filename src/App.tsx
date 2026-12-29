import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Lock, Megaphone, ShieldCheck } from 'lucide-react';
import type {
  AppRoute,
  ChapterData,
  ChapterStatus,
  ClassLevel,
  GamificationState,
  MockResultRecord,
  StudentNoteRecord,
  StudentProfile,
  StudyStreak,
} from './types/study';
import { findChapterById } from './data/syllabus';
import { parseHashToRoute, routeToHash } from './lib/router';
import {
  loadChapterNotes,
  loadChapterStatuses,
  loadClassLevel,
  loadMockResults,
  loadStudentProfile,
  loadTheme,
  saveChapterNotes,
  saveChapterStatuses,
  saveClassLevel,
  saveMockResults,
  saveStudentProfile,
  saveTheme,
  updateAndLoadStreak,
} from './lib/storage';
import {
  fetchChapterStudyPack,
  fetchMoreChapterQuestions,
  fetchTopperNotes,
  isCoreStaticChapter,
  loadAllChapterCache,
  loadCustomPdfLinks,
  loadCustomVideoLinks,
  mergeChapterWithCache,
  sanitizeExternalUrl,
  saveAllChapterCache,
  saveCustomPdfLinks,
  saveCustomVideoLinks,
  type ChapterCacheMap,
} from './lib/contentCache';
import {
  getLocalDateKey,
  getRankForXp,
  loadGamification,
  saveGamification,
  XP_REWARDS,
} from './lib/gamification';
import { AppHeader } from './components/AppHeader';
import { BreadcrumbBar } from './components/BreadcrumbBar';
import { AiTutorDrawer } from './components/AiTutorDrawer';
import { OnboardingModal } from './components/OnboardingModal';
import { AdminControlModal } from './components/AdminControlModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { XpToast } from './components/XpToast';
import { fetchPublicConfig, type PublicSiteConfig } from './lib/adminClient';
import { LandingPage } from './pages/LandingPage';
import { ClassHubPage } from './pages/ClassHubPage';
import { SubjectRoadmapPage } from './pages/SubjectRoadmapPage';
import { ChapterLaunchpadPage } from './pages/ChapterLaunchpadPage';
import { RevisionVaultPage } from './pages/RevisionVaultPage';
import { SamplePapersVaultPage } from './pages/SamplePapersVaultPage';
import { NcertReaderPage } from './pages/modules/NcertReaderPage';
import { VideoClassroomPage } from './pages/modules/VideoClassroomPage';
import { SummaryNotesPage } from './pages/modules/SummaryNotesPage';
import { PersonalNotesStudioPage } from './pages/modules/PersonalNotesStudioPage';
import { PyqBankPage } from './pages/modules/PyqBankPage';
import { ExamArenaPage } from './pages/modules/ExamArenaPage';
import { VivaStudioPage } from './pages/modules/VivaStudioPage';

export function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseHashToRoute(window.location.hash) : { page: 'landing' },
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [lastClassLevel, setLastClassLevel] = useState<ClassLevel>(() => loadClassLevel());
  const [statuses, setStatuses] = useState<Record<string, ChapterStatus>>(() =>
    loadChapterStatuses(),
  );
  const [notes, setNotes] = useState<Record<string, StudentNoteRecord>>(() =>
    loadChapterNotes(),
  );
  const [mockResults, setMockResults] = useState<Record<string, MockResultRecord>>(() =>
    loadMockResults(),
  );
  const [aiCache, setAiCache] = useState<ChapterCacheMap>(() => loadAllChapterCache());
  const [profile, setProfile] = useState<StudentProfile | null>(() => loadStudentProfile());
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [streak] = useState<StudyStreak>(() => updateAndLoadStreak());
  const [gamification, setGamification] = useState<GamificationState>(() => loadGamification());
  const [xpToast, setXpToast] = useState<{
    amount: number;
    reason: string;
    levelUpTitle?: string;
  } | null>(null);
  const xpTimerRef = useRef<number | null>(null);
  const [customPdfLinks, setCustomPdfLinks] = useState<Record<string, string>>(() =>
    loadCustomPdfLinks(),
  );
  const [customVideoLinks, setCustomVideoLinks] = useState<Record<string, string>>(() =>
    loadCustomVideoLinks(),
  );
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [publicConfig, setPublicConfig] = useState<PublicSiteConfig>({
    announcement: { message: '', active: false, updatedAt: null },
    customPdfLinks: {},
    customVideoLinks: {},
    maintenanceMode: false,
    aiTutorEnabled: true,
  });
  const [autoLoadingIds, setAutoLoadingIds] = useState<Record<string, boolean>>({});
  const [autoLoadErrors, setAutoLoadErrors] = useState<Record<string, string>>({});
  const [loadingTopperIds, setLoadingTopperIds] = useState<Record<string, boolean>>({});
  const [topperErrors, setTopperErrors] = useState<Record<string, string>>({});
  const [generatingMoreKey, setGeneratingMoreKey] = useState<string>('');
  const [moreErrors, setMoreErrors] = useState<Record<string, string>>({});
  const [tutorOpen, setTutorOpen] = useState(false);

  const inFlightPackRef = useRef<Set<string>>(new Set());
  const inFlightTopperRef = useRef<Set<string>>(new Set());

  const showXpToast = useCallback((amount: number, reason: string, prevXp: number, nextXp: number) => {
    const prevRank = getRankForXp(prevXp).current;
    const nextRank = getRankForXp(nextXp).current;
    const levelUpTitle = nextRank.level > prevRank.level ? `Level ${nextRank.level}: ${nextRank.title}` : undefined;
    setXpToast({ amount, reason, levelUpTitle });
    if (xpTimerRef.current) window.clearTimeout(xpTimerRef.current);
    xpTimerRef.current = window.setTimeout(() => setXpToast(null), 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (xpTimerRef.current) window.clearTimeout(xpTimerRef.current);
    };
  }, []);

  // Sync theme to document root
  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  // Fetch safe public site configuration published by Admin
  useEffect(() => {
    let cancelled = false;
    fetchPublicConfig()
      .then((cfg) => {
        if (!cancelled) setPublicConfig(cfg);
      })
      .catch(() => {
        // Silently keep defaults if server config is unreachable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep canonical URL, og:url, and document title synced for search engines
  useEffect(() => {
    const originUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = originUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = originUrl;

    const baseTitle = 'Toppers Desk';
    if (route.page === 'landing') {
      document.title = baseTitle;
    } else if (route.page === 'class') {
      document.title = `Class ${route.classId} CBSE Syllabus & Notes – Toppers Desk`;
    } else if (route.page === 'subject') {
      document.title = `Class ${route.classId} ${route.subjectId.replace(/-/g, ' ')} – Toppers Desk`;
    } else if (route.page === 'chapter' || route.page === 'module') {
      const ch = findChapterById(route.chapterId);
      document.title = ch
        ? `${ch.title} (Class ${ch.classLevel}) – Toppers Desk`
        : baseTitle;
    } else if (route.page === 'vault') {
      document.title = 'Revision Vault – Toppers Desk';
    } else if (route.page === 'sample-papers') {
      document.title = 'CBSE Sample Papers – Toppers Desk';
    }
  }, [route]);

  // Listen to browser hash navigation (Back / Forward)
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashToRoute(window.location.hash);
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const nextHash = routeToHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(next);
    if (
      next.page === 'class' ||
      next.page === 'subject' ||
      next.page === 'chapter' ||
      next.page === 'module'
    ) {
      setLastClassLevel(next.classId);
      saveClassLevel(next.classId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleChangeStatus = useCallback(
    (chapterId: string, status: ChapterStatus) => {
      setStatuses((prev) => {
        const next = { ...prev, [chapterId]: status };
        saveChapterStatuses(next);
        return next;
      });
      if (status === 'learned') {
        setGamification((prev) => {
          if (prev.awardedChapterMaster.includes(chapterId)) return prev;
          const nextXp = prev.xp + XP_REWARDS.masterChapter;
          const next: GamificationState = {
            ...prev,
            xp: nextXp,
            awardedChapterMaster: [...prev.awardedChapterMaster, chapterId],
          };
          saveGamification(next);
          showXpToast(XP_REWARDS.masterChapter, 'Chapter Mastered!', prev.xp, nextXp);
          return next;
        });
      }
    },
    [showXpToast],
  );

  const handleSaveNote = useCallback(
    (chapterId: string, content: string) => {
      setNotes((prev) => {
        const next: Record<string, StudentNoteRecord> = {
          ...prev,
          [chapterId]: { content, updatedAt: new Date().toISOString() },
        };
        saveChapterNotes(next);
        return next;
      });
      if (content.trim().length >= 8) {
        setGamification((prev) => {
          if (prev.awardedNoteSaves.includes(chapterId)) return prev;
          const nextXp = prev.xp + XP_REWARDS.saveNotes;
          const next: GamificationState = {
            ...prev,
            xp: nextXp,
            awardedNoteSaves: [...prev.awardedNoteSaves, chapterId],
          };
          saveGamification(next);
          showXpToast(XP_REWARDS.saveNotes, 'Personal Notes Saved!', prev.xp, nextXp);
          return next;
        });
      }
    },
    [showXpToast],
  );

  const handleSaveMockResult = useCallback(
    (record: MockResultRecord) => {
      setMockResults((prev) => {
        const existing = prev[record.chapterId];
        const next =
          !existing || record.accuracy >= existing.accuracy
            ? { ...prev, [record.chapterId]: record }
            : prev;
        saveMockResults(next);
        return next;
      });
      setGamification((prev) => {
        const nextXp = prev.xp + XP_REWARDS.completeMock;
        const next: GamificationState = { ...prev, xp: nextXp };
        saveGamification(next);
        showXpToast(XP_REWARDS.completeMock, 'CBT Mock Test Completed!', prev.xp, nextXp);
        return next;
      });
    },
    [showXpToast],
  );

  const handleVivaPassed = useCallback(
    (chapterTitle: string, score: number) => {
      setGamification((prev) => {
        const nextXp = prev.xp + XP_REWARDS.passViva;
        const next: GamificationState = { ...prev, xp: nextXp };
        saveGamification(next);
        showXpToast(
          XP_REWARDS.passViva,
          `Passed AI Oral Viva (${score}/5) · ${chapterTitle}`,
          prev.xp,
          nextXp,
        );
        return next;
      });
    },
    [showXpToast],
  );

  const handleCompleteWarmup = useCallback(
    (score: number) => {
      const todayKey = getLocalDateKey();
      setGamification((prev) => {
        if (prev.lastWarmupDate === todayKey) return prev;
        const nextXp = prev.xp + XP_REWARDS.dailyWarmup;
        const next: GamificationState = {
          ...prev,
          xp: nextXp,
          lastWarmupDate: todayKey,
          warmupCompletedScore: score,
        };
        saveGamification(next);
        showXpToast(XP_REWARDS.dailyWarmup, `Daily Brain Warmup (${score}/3)!`, prev.xp, nextXp);
        return next;
      });
    },
    [showXpToast],
  );

  // Resolve active raw & cache-merged chapter
  const rawActiveChapter: ChapterData | null = useMemo(() => {
    if (route.page === 'chapter' || route.page === 'module') {
      return findChapterById(route.chapterId);
    }
    return null;
  }, [route]);

  const activeChapter: ChapterData | null = useMemo(() => {
    if (!rawActiveChapter) return null;
    const effectivePdf =
      publicConfig.customPdfLinks[rawActiveChapter.id] || customPdfLinks[rawActiveChapter.id];
    const effectiveVideo =
      publicConfig.customVideoLinks[rawActiveChapter.id] || customVideoLinks[rawActiveChapter.id];
    return mergeChapterWithCache(
      rawActiveChapter,
      aiCache[rawActiveChapter.id],
      effectivePdf,
      effectiveVideo,
    );
  }, [rawActiveChapter, aiCache, customPdfLinks, customVideoLinks, publicConfig]);

  const activeClassLevel: ClassLevel = useMemo(() => {
    if (
      route.page === 'class' ||
      route.page === 'subject' ||
      route.page === 'chapter' ||
      route.page === 'module'
    ) {
      return route.classId;
    }
    return lastClassLevel;
  }, [route, lastClassLevel]);

  const triggerAutoLoadPack = useCallback(async (chapter: ChapterData, force = false) => {
    if (!force && isCoreStaticChapter(chapter.id)) return;
    if (inFlightPackRef.current.has(chapter.id)) return;

    inFlightPackRef.current.add(chapter.id);
    setAutoLoadingIds((prev) => ({ ...prev, [chapter.id]: true }));
    setAutoLoadErrors((prev) => {
      const next = { ...prev };
      delete next[chapter.id];
      return next;
    });

    try {
      const pack = await fetchChapterStudyPack(chapter);
      setAiCache((prev) => {
        const currentEntry = prev[chapter.id] || {
          extraSolutions: [],
          extraPyqs: [],
        };
        const updated: ChapterCacheMap = {
          ...prev,
          [chapter.id]: {
            ...currentEntry,
            generatedPack: pack,
          },
        };
        saveAllChapterCache(updated);
        return updated;
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to auto-load full study material right now.';
      setAutoLoadErrors((prev) => ({ ...prev, [chapter.id]: msg }));
    } finally {
      inFlightPackRef.current.delete(chapter.id);
      setAutoLoadingIds((prev) => {
        const next = { ...prev };
        delete next[chapter.id];
        return next;
      });
    }
  }, []);

  // Automatically load full Q&A, PYQs & summaries when opening 4A, 4C, 4D, or 4E
  useEffect(() => {
    if (route.page !== 'module' || !rawActiveChapter) return;
    if (
      route.module !== 'ncert' &&
      route.module !== 'notes' &&
      route.module !== 'studio' &&
      route.module !== 'pyqs'
    )
      return;
    if (isCoreStaticChapter(rawActiveChapter.id)) return;
    if (aiCache[rawActiveChapter.id]?.generatedPack) return;
    if (autoLoadErrors[rawActiveChapter.id]) return;

    void triggerAutoLoadPack(rawActiveChapter);
  }, [route, rawActiveChapter, aiCache, autoLoadErrors, triggerAutoLoadPack]);

  const handleGenerateMore = useCallback(
    async (chapter: ChapterData, kind: 'ncert' | 'pyq') => {
      const key = `${chapter.id}:${kind}`;
      if (generatingMoreKey === key) return;

      setGeneratingMoreKey(key);
      setMoreErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });

      const existingQuestions =
        kind === 'ncert'
          ? chapter.solutions.map((s) => s.question)
          : chapter.pyqs.map((q) => q.question);

      try {
        const result = await fetchMoreChapterQuestions(chapter, kind, existingQuestions);
        setAiCache((prev) => {
          const currentEntry = prev[chapter.id] || {
            extraSolutions: [],
            extraPyqs: [],
          };
          const updatedEntry = {
            ...currentEntry,
            extraSolutions:
              kind === 'ncert' && result.solutions?.length
                ? [...(currentEntry.extraSolutions || []), ...result.solutions]
                : currentEntry.extraSolutions || [],
            extraPyqs:
              kind === 'pyq' && result.pyqs?.length
                ? [...(currentEntry.extraPyqs || []), ...result.pyqs]
                : currentEntry.extraPyqs || [],
          };
          const updated: ChapterCacheMap = { ...prev, [chapter.id]: updatedEntry };
          saveAllChapterCache(updated);
          return updated;
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to generate more questions right now.';
        setMoreErrors((prev) => ({ ...prev, [key]: msg }));
      } finally {
        setGeneratingMoreKey('');
      }
    },
    [generatingMoreKey],
  );

  const handleGenerateTopperNotes = useCallback(async (chapter: ChapterData) => {
    if (inFlightTopperRef.current.has(chapter.id)) return;
    inFlightTopperRef.current.add(chapter.id);
    setLoadingTopperIds((prev) => ({ ...prev, [chapter.id]: true }));
    setTopperErrors((prev) => {
      const next = { ...prev };
      delete next[chapter.id];
      return next;
    });

    try {
      const topper = await fetchTopperNotes(chapter);
      setAiCache((prev) => {
        const currentEntry = prev[chapter.id] || {
          extraSolutions: [],
          extraPyqs: [],
        };
        const updated: ChapterCacheMap = {
          ...prev,
          [chapter.id]: {
            ...currentEntry,
            topperNotes: topper,
          },
        };
        saveAllChapterCache(updated);
        return updated;
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not generate Topper Exam Notes right now.';
      setTopperErrors((prev) => ({ ...prev, [chapter.id]: msg }));
    } finally {
      inFlightTopperRef.current.delete(chapter.id);
      setLoadingTopperIds((prev) => {
        const next = { ...prev };
        delete next[chapter.id];
        return next;
      });
    }
  }, []);

  const handleSaveCustomPdfUrl = useCallback((chapterId: string, url: string) => {
    const clean = sanitizeExternalUrl(url);
    setCustomPdfLinks((prev) => {
      const next = { ...prev };
      if (clean) {
        next[chapterId] = clean;
      } else {
        delete next[chapterId];
      }
      saveCustomPdfLinks(next);
      return next;
    });
  }, []);

  const handleSaveCustomVideoUrl = useCallback((chapterId: string, url: string) => {
    const clean = sanitizeExternalUrl(url);
    setCustomVideoLinks((prev) => {
      const next = { ...prev };
      if (clean) {
        next[chapterId] = clean;
      } else {
        delete next[chapterId];
      }
      saveCustomVideoLinks(next);
      return next;
    });
  }, []);

  const handleSaveProfile = useCallback(
    (next: StudentProfile) => {
      const isFirstTime = !profile;
      const classChanged = profile?.classLevel !== next.classLevel;
      saveStudentProfile(next);
      setProfile(next);
      setLastClassLevel(next.classLevel);
      setProfileModalOpen(false);
      if (isFirstTime || classChanged) {
        navigate({ page: 'class', classId: next.classLevel });
      }
    },
    [profile, navigate],
  );

  // Auto-generate Topper Exam Notes on Notes Studio open (sequentially after base pack load)
  useEffect(() => {
    if (route.page !== 'module' || route.module !== 'notes' || !rawActiveChapter) return;
    if (aiCache[rawActiveChapter.id]?.topperNotes) return;
    if (topperErrors[rawActiveChapter.id]) return;
    const needsBasePack =
      !isCoreStaticChapter(rawActiveChapter.id) &&
      !aiCache[rawActiveChapter.id]?.generatedPack &&
      !autoLoadErrors[rawActiveChapter.id];
    if (needsBasePack || autoLoadingIds[rawActiveChapter.id]) return;

    void handleGenerateTopperNotes(rawActiveChapter);
  }, [
    route,
    rawActiveChapter,
    aiCache,
    topperErrors,
    autoLoadErrors,
    autoLoadingIds,
    handleGenerateTopperNotes,
  ]);

  const isCurrentAutoLoading = Boolean(rawActiveChapter && autoLoadingIds[rawActiveChapter.id]);
  const currentAutoLoadError = rawActiveChapter ? autoLoadErrors[rawActiveChapter.id] || '' : '';
  const hasCurrentAiPack = Boolean(rawActiveChapter && aiCache[rawActiveChapter.id]?.generatedPack);
  const currentTopperNotes = rawActiveChapter ? aiCache[rawActiveChapter.id]?.topperNotes : undefined;
  const isCurrentLoadingTopper = Boolean(rawActiveChapter && loadingTopperIds[rawActiveChapter.id]);
  const currentTopperError = rawActiveChapter ? topperErrors[rawActiveChapter.id] || '' : '';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <AppHeader
        route={route}
        theme={theme}
        studentProfile={profile}
        streakCount={streak.count}
        xp={gamification.xp}
        onToggleTheme={handleToggleTheme}
        onNavigate={navigate}
        onOpenTutor={() => setTutorOpen(true)}
        onOpenProfile={() => setProfileModalOpen(true)}
      />

      {publicConfig.maintenanceMode && (
        <div
          role="status"
          className="no-print border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Scheduled update in progress — some features may briefly refresh.</span>
          </span>
        </div>
      )}

      {publicConfig.announcement.active && publicConfig.announcement.message && (
        <div
          role="status"
          className="no-print border-b border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-blue-50 to-violet-50 px-4 py-2 text-center text-xs font-semibold text-indigo-900 dark:border-indigo-900/60 dark:from-indigo-950/55 dark:via-slate-900 dark:to-violet-950/55 dark:text-indigo-200"
        >
          <span className="inline-flex items-center gap-1.5">
            <Megaphone className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>{publicConfig.announcement.message}</span>
          </span>
        </div>
      )}

      <BreadcrumbBar route={route} onNavigate={navigate} />

      <div className="flex-1">
      {route.page === 'landing' && (
        <LandingPage
          statuses={statuses}
          studentProfile={profile}
          streakCount={streak.count}
          onNavigate={navigate}
          onOpenTutor={() => setTutorOpen(true)}
        />
      )}

      {route.page === 'class' && (
        <ClassHubPage
          classId={route.classId}
          statuses={statuses}
          notes={notes}
          studentProfile={profile}
          streakCount={streak.count}
          gamification={gamification}
          onCompleteWarmup={handleCompleteWarmup}
          onNavigate={navigate}
        />
      )}

      {route.page === 'subject' && (
        <SubjectRoadmapPage
          classId={route.classId}
          subjectId={route.subjectId}
          statuses={statuses}
          notes={notes}
          onChangeStatus={handleChangeStatus}
          onNavigate={navigate}
        />
      )}

      {route.page === 'chapter' && activeChapter && (
        <ChapterLaunchpadPage
          chapter={activeChapter}
          status={statuses[activeChapter.id] || 'unstarted'}
          noteRecord={notes[activeChapter.id]}
          lastMockResult={mockResults[activeChapter.id]}
          onChangeStatus={handleChangeStatus}
          onNavigate={navigate}
        />
      )}

      {route.page === 'vault' && (
        <RevisionVaultPage
          statuses={statuses}
          notes={notes}
          onNavigate={navigate}
        />
      )}

      {route.page === 'sample-papers' && <SamplePapersVaultPage />}

      {route.page === 'module' && activeChapter && rawActiveChapter && (
        <>
          {route.module === 'ncert' && (
            <NcertReaderPage
              chapter={activeChapter}
              isAutoLoading={isCurrentAutoLoading}
              autoLoadError={currentAutoLoadError}
              hasAiPack={hasCurrentAiPack}
              onRetryAutoLoad={() => void triggerAutoLoadPack(rawActiveChapter, true)}
              isGeneratingMore={generatingMoreKey === `${activeChapter.id}:ncert`}
              moreError={moreErrors[`${activeChapter.id}:ncert`] || ''}
              onGenerateMore={() => void handleGenerateMore(activeChapter, 'ncert')}
            />
          )}
          {route.module === 'videos' && <VideoClassroomPage chapter={activeChapter} />}
          {route.module === 'notes' && (
            <SummaryNotesPage
              chapter={activeChapter}
              isAutoLoading={isCurrentAutoLoading}
              autoLoadError={currentAutoLoadError}
              hasAiPack={hasCurrentAiPack}
              onRetryAutoLoad={() => void triggerAutoLoadPack(rawActiveChapter, true)}
              topperNotes={currentTopperNotes}
              isLoadingTopper={isCurrentLoadingTopper}
              topperError={currentTopperError}
              onGenerateTopperNotes={() => void handleGenerateTopperNotes(activeChapter)}
              onSaveCustomPdfUrl={adminAuthenticated ? handleSaveCustomPdfUrl : undefined}
              onNavigate={navigate}
            />
          )}
          {route.module === 'studio' && (
            <PersonalNotesStudioPage
              chapter={activeChapter}
              noteRecord={notes[activeChapter.id]}
              onSaveNote={handleSaveNote}
            />
          )}
          {route.module === 'pyqs' && (
            <PyqBankPage
              chapter={activeChapter}
              isAutoLoading={isCurrentAutoLoading}
              autoLoadError={currentAutoLoadError}
              hasAiPack={hasCurrentAiPack}
              onRetryAutoLoad={() => void triggerAutoLoadPack(rawActiveChapter, true)}
              isGeneratingMore={generatingMoreKey === `${activeChapter.id}:pyq`}
              moreError={moreErrors[`${activeChapter.id}:pyq`] || ''}
              onGenerateMore={() => void handleGenerateMore(activeChapter, 'pyq')}
            />
          )}
          {route.module === 'mock' && (
            <ExamArenaPage
              chapter={activeChapter}
              lastResult={mockResults[activeChapter.id]}
              onSaveResult={handleSaveMockResult}
              onNavigate={navigate}
            />
          )}
          {route.module === 'viva' && (
            <VivaStudioPage
              chapter={activeChapter}
              studentProfile={profile}
              onNavigate={navigate}
              onVivaPassed={handleVivaPassed}
            />
          )}
        </>
      )}
      </div>

      {/* Minimal Footer with Quick Resource Editor Trigger */}
      <footer className="no-print border-t border-slate-200/80 bg-white/80 py-6 dark:border-slate-800/80 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 dark:text-slate-400">
          <p>
            Toppers Desk · Copyright-safe CBSE study workspace using official NCERT syllabi, public YouTube searches, and original AI-crafted notes.
          </p>
          <button
            type="button"
            onClick={() => setAdminModalOpen(true)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              adminAuthenticated
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:text-indigo-300'
            }`}
          >
            {adminAuthenticated ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{adminAuthenticated ? 'Admin Control · Unlocked' : 'Admin Control'}</span>
          </button>
        </div>
      </footer>

      {xpToast && (
        <XpToast
          amount={xpToast.amount}
          reason={xpToast.reason}
          levelUpTitle={xpToast.levelUpTitle}
        />
      )}

      <AiTutorDrawer
        open={tutorOpen}
        onOpenChange={setTutorOpen}
        classLevel={activeClassLevel}
        activeChapter={activeChapter}
        studentProfile={profile}
      />

      <OnboardingModal
        open={!profile || profileModalOpen}
        mode={profile ? 'edit' : 'onboarding'}
        initialProfile={profile}
        onSave={handleSaveProfile}
        onClose={profile ? () => setProfileModalOpen(false) : undefined}
      />

      <AdminControlModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        defaultClassLevel={activeClassLevel}
        defaultChapterId={rawActiveChapter?.id}
        onPublicConfigUpdated={(partial) =>
          setPublicConfig((prev) => ({
            ...prev,
            ...partial,
          }))
        }
        onAuthChange={setAdminAuthenticated}
      />

      <OfflineIndicator />
    </div>
  );
}

export default App;
