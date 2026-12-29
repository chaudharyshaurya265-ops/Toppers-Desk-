import type {
  ChapterData,
  ClassCurriculum,
  ClassLevel,
} from '../types/study';
import { CLASS_9_CURRICULUM } from './class9Syllabus';
import { CLASS_10_CURRICULUM } from './class10Syllabus';
import { CLASS_12_CURRICULUM } from './class12Syllabus';

export const CURRICULUM: Record<ClassLevel, ClassCurriculum> = {
  '9': CLASS_9_CURRICULUM,
  '10': CLASS_10_CURRICULUM,
  '12': CLASS_12_CURRICULUM,
};

export function getAllChapters(): ChapterData[] {
  const list: ChapterData[] = [];
  for (const level of ['9', '10', '12'] as ClassLevel[]) {
    for (const subj of CURRICULUM[level].subjects) {
      for (const ch of subj.chapters) {
        list.push(ch);
      }
    }
  }
  return list;
}

export function findChapterById(id: string | null): ChapterData | null {
  if (!id) return null;
  for (const level of ['9', '10', '12'] as ClassLevel[]) {
    for (const subj of CURRICULUM[level].subjects) {
      const found = subj.chapters.find((c) => c.id === id);
      if (found) return found;
    }
  }
  return null;
}

export function searchChapters(query: string): ChapterData[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return getAllChapters().filter(
    (ch) =>
      ch.title.toLowerCase().includes(q) ||
      ch.subjectName.toLowerCase().includes(q) ||
      `class ${ch.classLevel}`.includes(q) ||
      ch.bookName.toLowerCase().includes(q) ||
      ch.topics.some((t) => t.toLowerCase().includes(q)),
  );
}
