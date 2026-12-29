import { ArrowLeft, ChevronRight } from 'lucide-react';
import type { AppRoute } from '../types/study';
import { CURRICULUM, findChapterById } from '../data/syllabus';
import { getBackRoute, MODULE_LABELS } from '../lib/router';

interface BreadcrumbBarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function BreadcrumbBar({ route, onNavigate }: BreadcrumbBarProps) {
  if (route.page === 'landing') return null;

  const backRoute = getBackRoute(route);
  const crumbs: Array<{ label: string; target?: AppRoute }> = [
    { label: 'Home', target: { page: 'landing' } },
  ];

  if (route.page === 'vault') {
    crumbs.push({ label: 'Revision Vault' });
  } else if (route.page === 'sample-papers') {
    crumbs.push({ label: 'CBSE Sample Papers' });
  } else if (
    route.page === 'class' ||
    route.page === 'subject' ||
    route.page === 'chapter' ||
    route.page === 'module'
  ) {
    const cls = CURRICULUM[route.classId];
    crumbs.push({
      label: cls.label,
      target: route.page === 'class' ? undefined : { page: 'class', classId: route.classId },
    });

    if (route.page === 'subject' || route.page === 'chapter' || route.page === 'module') {
      const subj = cls.subjects.find((s) => s.meta.key === route.subjectId);
      crumbs.push({
        label: subj?.meta.shortName || subj?.meta.name || route.subjectId,
        target:
          route.page === 'subject'
            ? undefined
            : { page: 'subject', classId: route.classId, subjectId: route.subjectId },
      });
    }

    if (route.page === 'chapter' || route.page === 'module') {
      const ch = findChapterById(route.chapterId);
      crumbs.push({
        label: ch?.title || route.chapterId,
        target:
          route.page === 'chapter'
            ? undefined
            : {
                page: 'chapter',
                classId: route.classId,
                subjectId: route.subjectId,
                chapterId: route.chapterId,
              },
      });
    }

    if (route.page === 'module') {
      crumbs.push({ label: MODULE_LABELS[route.module] });
    }
  }

  return (
    <div className="no-print sticky top-16 z-30 border-b border-slate-200/80 bg-slate-50/92 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
      <div className="mx-auto flex min-h-[46px] max-w-7xl items-center gap-3 px-4 py-1.5 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate(backRoute)}
          className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:text-blue-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back</span>
        </button>

        <nav
          aria-label="Breadcrumb"
          className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto text-xs text-slate-500 dark:text-slate-400"
        >
          {crumbs.map((c, idx) => (
            <span key={`${c.label}-${idx}`} className="inline-flex shrink-0 items-center gap-1">
              {idx > 0 && (
                <ChevronRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-700" aria-hidden="true" />
              )}
              {c.target ? (
                <button
                  type="button"
                  onClick={() => onNavigate(c.target!)}
                  className="max-w-[160px] truncate transition-colors hover:text-blue-700 dark:hover:text-blue-400"
                >
                  {c.label}
                </button>
              ) : (
                <span className="max-w-[220px] truncate font-semibold text-slate-900 dark:text-slate-100">
                  {c.label}
                </span>
              )}
            </span>
          ))}
        </nav>
      </div>
    </div>
  );
}
