import type { AppRoute, ChapterModule, ClassLevel, SubjectKey } from '../types/study';
import { CURRICULUM, findChapterById } from '../data/syllabus';

const VALID_CLASSES: ClassLevel[] = ['9', '10', '12'];
const VALID_MODULES: ChapterModule[] = ['ncert', 'videos', 'notes', 'studio', 'pyqs', 'mock', 'viva'];

export const MODULE_LABELS: Record<ChapterModule, string> = {
  ncert: 'NCERT Book & Solutions',
  videos: 'Video Classroom',
  notes: 'Deep Knowledge Engine',
  studio: 'Personal Notes & Flash Revision',
  pyqs: '10-Year PYQs & Model Papers',
  mock: 'Exam Arena (CBT Mock Test)',
  viva: 'Exam Arena (AI Oral Viva)',
};

export function routeToHash(route: AppRoute): string {
  switch (route.page) {
    case 'landing':
      return '#/';
    case 'vault':
      return '#/vault';
    case 'sample-papers':
      return '#/sample-papers';
    case 'class':
      return `#/class/${route.classId}`;
    case 'subject':
      return `#/class/${route.classId}/${route.subjectId}`;
    case 'chapter':
      return `#/class/${route.classId}/${route.subjectId}/${route.chapterId}`;
    case 'module':
      return `#/class/${route.classId}/${route.subjectId}/${route.chapterId}/${route.module}`;
  }
}

export function parseHashToRoute(rawHash: string): AppRoute {
  const cleaned = rawHash.replace(/^#\/?/, '').trim();
  if (!cleaned) return { page: 'landing' };

  const parts = cleaned.split('/').filter(Boolean);
  if (parts[0] === 'vault') return { page: 'vault' };
  if (parts[0] === 'sample-papers') return { page: 'sample-papers' };

  if (parts[0] === 'class' && parts[1] && VALID_CLASSES.includes(parts[1] as ClassLevel)) {
    const classId = parts[1] as ClassLevel;
    if (!parts[2]) return { page: 'class', classId };

    const subjEntry = CURRICULUM[classId].subjects.find(
      (s) => s.meta.key === (parts[2] as SubjectKey),
    );
    if (!subjEntry) return { page: 'class', classId };

    const subjectId = subjEntry.meta.key;
    if (!parts[3]) return { page: 'subject', classId, subjectId };

    const ch = subjEntry.chapters.find((c) => c.id === parts[3]);
    if (!ch) return { page: 'subject', classId, subjectId };

    if (parts[4] && VALID_MODULES.includes(parts[4] as ChapterModule)) {
      return {
        page: 'module',
        classId,
        subjectId,
        chapterId: ch.id,
        module: parts[4] as ChapterModule,
      };
    }

    return { page: 'chapter', classId, subjectId, chapterId: ch.id };
  }

  // Fallback for legacy #<chapterId>:<tab> links
  if (parts.length === 1 && parts[0].includes(':')) {
    const [legacyId, legacyTab] = parts[0].split(':');
    const found = findChapterById(legacyId);
    if (found) {
      const mappedModule: ChapterModule =
        legacyTab === 'summary' ? 'notes' : (VALID_MODULES.includes(legacyTab as ChapterModule) ? (legacyTab as ChapterModule) : 'ncert');
      return {
        page: 'module',
        classId: found.classLevel,
        subjectId: found.subjectKey,
        chapterId: found.id,
        module: mappedModule,
      };
    }
  }

  return { page: 'landing' };
}

export function getBackRoute(route: AppRoute): AppRoute {
  switch (route.page) {
    case 'landing':
    case 'vault':
    case 'sample-papers':
    case 'class':
      return { page: 'landing' };
    case 'subject':
      return { page: 'class', classId: route.classId };
    case 'chapter':
      return { page: 'subject', classId: route.classId, subjectId: route.subjectId };
    case 'module':
      return {
        page: 'chapter',
        classId: route.classId,
        subjectId: route.subjectId,
        chapterId: route.chapterId,
      };
  }
}

export function getStatusDisplay(status: 'unstarted' | 'needs-revision' | 'learned'): {
  label: string;
  colorClass: string;
} {
  if (status === 'learned') {
    return {
      label: 'Mastered',
      colorClass: 'text-emerald-700 dark:text-emerald-400',
    };
  }
  if (status === 'needs-revision') {
    return {
      label: 'Needs Revision',
      colorClass: 'text-amber-700 dark:text-amber-400',
    };
  }
  return {
    label: 'Not Started',
    colorClass: 'text-slate-500 dark:text-slate-400',
  };
}
