import type {
  ChapterData,
  FormulaItem,
  LongSection,
  NcertSolution,
  PYQItem,
  TopperNotesData,
} from '../types/study';
import { postAiJson } from './aiClient';

const CACHE_STORAGE_KEY = 'boarddesk-ai-cache-v1';
const CUSTOM_PDF_KEY = 'boarddesk-custom-pdf-links-v1';
const CUSTOM_VIDEO_KEY = 'boarddesk-custom-video-links-v1';

export const RICH_STATIC_CHAPTER_IDS = new Set([
  's10-1',
  's10-9',
  'm10-8',
  '12-physics-ray-optics',
]);

export interface GeneratedChapterPack {
  solutions: NcertSolution[];
  pyqs: PYQItem[];
  briefSummary: {
    bullets: string[];
    formulasOrDates: FormulaItem[];
    examTips: string[];
  };
  longSummary: LongSection[];
  generatedAt: string;
}

export interface ChapterCacheEntry {
  generatedPack?: GeneratedChapterPack;
  topperNotes?: TopperNotesData;
  extraSolutions: NcertSolution[];
  extraPyqs: PYQItem[];
}

export type ChapterCacheMap = Record<string, ChapterCacheEntry>;

export function isCoreStaticChapter(chapterId: string): boolean {
  return RICH_STATIC_CHAPTER_IDS.has(chapterId);
}

export function sanitizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function loadCustomPdfLinks(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_PDF_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCustomPdfLinks(links: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_PDF_KEY, JSON.stringify(links));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomVideoLinks(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_VIDEO_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCustomVideoLinks(links: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_VIDEO_KEY, JSON.stringify(links));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAllChapterCache(): ChapterCacheMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ChapterCacheMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAllChapterCache(cache: ChapterCacheMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore quota overflow silently
  }
}

export function mergeChapterWithCache(
  chapter: ChapterData,
  entry?: ChapterCacheEntry,
  customPdfUrl?: string,
  customVideoUrl?: string,
): ChapterData {
  const resolvedPdf = sanitizeExternalUrl(customPdfUrl || chapter.customNotesPdfUrl || '');
  const resolvedVideo = sanitizeExternalUrl(customVideoUrl || chapter.customVideoUrl || '');
  if (!entry) {
    return {
      ...chapter,
      ...(resolvedPdf ? { customNotesPdfUrl: resolvedPdf } : {}),
      ...(resolvedVideo ? { customVideoUrl: resolvedVideo } : {}),
    };
  }
  const pack = entry.generatedPack;

  const baseSolutions = pack?.solutions?.length ? pack.solutions : chapter.solutions;
  const basePyqs = pack?.pyqs?.length ? pack.pyqs : chapter.pyqs;
  const baseBrief =
    pack?.briefSummary?.bullets?.length
      ? {
          bullets: pack.briefSummary.bullets,
          formulasOrDates:
            pack.briefSummary.formulasOrDates?.length
              ? pack.briefSummary.formulasOrDates
              : chapter.briefSummary.formulasOrDates,
          examTips:
            pack.briefSummary.examTips?.length
              ? pack.briefSummary.examTips
              : chapter.briefSummary.examTips,
        }
      : chapter.briefSummary;
  const baseLong = pack?.longSummary?.length ? pack.longSummary : chapter.longSummary;

  return {
    ...chapter,
    ...(resolvedPdf ? { customNotesPdfUrl: resolvedPdf } : {}),
    ...(resolvedVideo ? { customVideoUrl: resolvedVideo } : {}),
    solutions: [...baseSolutions, ...(entry.extraSolutions || [])],
    pyqs: [...basePyqs, ...(entry.extraPyqs || [])],
    briefSummary: baseBrief,
    longSummary: baseLong,
  };
}

export async function fetchChapterStudyPack(
  chapter: ChapterData,
): Promise<GeneratedChapterPack> {
  return postAiJson<GeneratedChapterPack>(
    '/api/ai/chapter-content',
    {
      classLevel: `Class ${chapter.classLevel}`,
      subject: chapter.subjectName,
      chapter: chapter.title,
      topics: chapter.topics,
    },
    'Could not auto-load AI study material right now.',
  );
}

export async function fetchTopperNotes(
  chapter: ChapterData,
): Promise<TopperNotesData> {
  return postAiJson<TopperNotesData>(
    '/api/ai/topper-notes',
    {
      classLevel: `Class ${chapter.classLevel}`,
      subject: chapter.subjectName,
      chapter: chapter.title,
      topics: chapter.topics,
    },
    'Could not generate Topper Exam Notes right now.',
  );
}

export async function fetchMoreChapterQuestions(
  chapter: ChapterData,
  kind: 'ncert' | 'pyq',
  existingQuestions: string[],
): Promise<{ solutions?: NcertSolution[]; pyqs?: PYQItem[] }> {
  return postAiJson<{ solutions?: NcertSolution[]; pyqs?: PYQItem[] }>(
    '/api/ai/more-questions',
    {
      classLevel: `Class ${chapter.classLevel}`,
      subject: chapter.subjectName,
      chapter: chapter.title,
      topics: chapter.topics,
      kind,
      existingQuestions: existingQuestions.slice(-12),
      count: kind === 'pyq' ? 4 : 3,
    },
    kind === 'pyq'
      ? 'Could not generate additional PYQs right now.'
      : 'Could not generate additional Q&A right now.',
  );
}
