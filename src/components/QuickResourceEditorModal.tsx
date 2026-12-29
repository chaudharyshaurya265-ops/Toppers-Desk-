import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  FileDown,
  Play,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import type { ClassLevel, SubjectKey } from '../types/study';
import { CURRICULUM, findChapterById } from '../data/syllabus';
import { sanitizeExternalUrl } from '../lib/contentCache';

interface QuickResourceEditorModalProps {
  open: boolean;
  onClose: () => void;
  defaultClassLevel: ClassLevel;
  defaultChapterId?: string;
  customPdfLinks: Record<string, string>;
  customVideoLinks: Record<string, string>;
  onSavePdfLink: (chapterId: string, url: string) => void;
  onSaveVideoLink: (chapterId: string, url: string) => void;
}

export function QuickResourceEditorModal({
  open,
  onClose,
  defaultClassLevel,
  defaultChapterId,
  customPdfLinks,
  customVideoLinks,
  onSavePdfLink,
  onSaveVideoLink,
}: QuickResourceEditorModalProps) {
  const [classId, setClassId] = useState<ClassLevel>(defaultClassLevel);
  const subjects = CURRICULUM[classId].subjects;
  const [subjectKey, setSubjectKey] = useState<SubjectKey>(subjects[0].meta.key);
  const selectedSubject =
    subjects.find((s) => s.meta.key === subjectKey) || subjects[0];
  const [chapterId, setChapterId] = useState<string>(
    defaultChapterId || selectedSubject.chapters[0]?.id || '',
  );
  const [pdfInput, setPdfInput] = useState('');
  const [videoInput, setVideoInput] = useState('');
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (!open) return;
    const initialChapter = defaultChapterId ? findChapterById(defaultChapterId) : null;
    const targetClass = initialChapter?.classLevel || defaultClassLevel;
    const targetSubj =
      initialChapter?.subjectKey || CURRICULUM[targetClass].subjects[0].meta.key;
    const targetChId =
      initialChapter?.id ||
      CURRICULUM[targetClass].subjects.find((s) => s.meta.key === targetSubj)?.chapters[0]?.id ||
      '';

    setClassId(targetClass);
    setSubjectKey(targetSubj);
    setChapterId(targetChId);
    setError('');
    setSavedNotice('');
  }, [open, defaultClassLevel, defaultChapterId]);

  useEffect(() => {
    setPdfInput(customPdfLinks[chapterId] || '');
    setVideoInput(customVideoLinks[chapterId] || '');
    setError('');
    setSavedNotice('');
  }, [chapterId, customPdfLinks, customVideoLinks]);

  const attachedEntries = useMemo(() => {
    const ids = new Set([...Object.keys(customPdfLinks), ...Object.keys(customVideoLinks)]);
    return Array.from(ids)
      .map((id) => {
        const ch = findChapterById(id);
        if (!ch) return null;
        return {
          chapter: ch,
          pdf: customPdfLinks[id] || '',
          video: customVideoLinks[id] || '',
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [customPdfLinks, customVideoLinks]);

  if (!open) return null;

  function handleSave() {
    const rawPdf = pdfInput.trim();
    const rawVid = videoInput.trim();

    const cleanPdf = rawPdf ? sanitizeExternalUrl(rawPdf) : '';
    const cleanVid = rawVid ? sanitizeExternalUrl(rawVid) : '';

    if (rawPdf && !cleanPdf) {
      setError('PDF Note Link must start with https:// or http:// (e.g., Google Drive share URL).');
      return;
    }
    if (rawVid && !cleanVid) {
      setError('YouTube Lecture URL must start with https:// or http://.');
      return;
    }

    onSavePdfLink(chapterId, cleanPdf);
    onSaveVideoLink(chapterId, cleanVid);
    setError('');
    setSavedNotice('Links saved locally for this chapter!');
    setTimeout(() => setSavedNotice(''), 2500);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
    >
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="resource-editor-title"
                className="text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                Quick Resource Editor
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Paste custom Google Drive PDF notes or YouTube lecture links for any chapter — no coding required.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resource editor"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="study-scroll max-h-[75vh] overflow-y-auto p-6 space-y-6">
          {/* Selectors */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="qre-class"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
              >
                Class
              </label>
              <select
                id="qre-class"
                value={classId}
                onChange={(e) => {
                  const nextClass = e.target.value as ClassLevel;
                  const firstSubj = CURRICULUM[nextClass].subjects[0];
                  setClassId(nextClass);
                  setSubjectKey(firstSubj.meta.key);
                  setChapterId(firstSubj.chapters[0]?.id || '');
                }}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="9">Class 9</option>
                <option value="10">Class 10</option>
                <option value="12">Class 12</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="qre-subject"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
              >
                Subject
              </label>
              <select
                id="qre-subject"
                value={selectedSubject.meta.key}
                onChange={(e) => {
                  const nextKey = e.target.value as SubjectKey;
                  const subj = CURRICULUM[classId].subjects.find((s) => s.meta.key === nextKey);
                  setSubjectKey(nextKey);
                  setChapterId(subj?.chapters[0]?.id || '');
                }}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {subjects.map((s) => (
                  <option key={s.meta.key} value={s.meta.key}>
                    {s.meta.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="qre-chapter"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
              >
                Chapter
              </label>
              <select
                id="qre-chapter"
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {selectedSubject.chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Ch {ch.chapterNumber}: {ch.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* URL Inputs */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="qre-pdf-url"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <FileDown className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>Custom PDF Note Link (Google Drive / Public PDF)</span>
              </label>
              <input
                id="qre-pdf-url"
                type="url"
                value={pdfInput}
                onChange={(e) => {
                  setPdfInput(e.target.value);
                  setError('');
                }}
                placeholder="https://drive.google.com/file/d/..."
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="qre-video-url"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Play className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span>Custom YouTube Lecture URL</span>
              </label>
              <input
                id="qre-video-url"
                type="url"
                value={videoInput}
                onChange={(e) => {
                  setVideoInput(e.target.value);
                  setError('');
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
              {error}
            </p>
          )}

          {savedNotice && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
              {savedNotice}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Stored safely in browser localStorage · Links only (no hosted files)
            </span>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-600 px-5 text-xs font-semibold text-white shadow-sm hover:brightness-105"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Save Chapter Links</span>
            </button>
          </div>

          {/* Saved Custom Links Overview */}
          <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Chapters With Custom Links ({attachedEntries.length})
            </h3>
            {attachedEntries.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                No custom PDF or YouTube links saved yet. Select any chapter above to attach one.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {attachedEntries.map(({ chapter, pdf, video }) => (
                  <li
                    key={chapter.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-900 dark:text-slate-100">
                        Class {chapter.classLevel} · {chapter.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {pdf && (
                          <a
                            href={pdf}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline dark:text-blue-400"
                          >
                            PDF <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {video && (
                          <a
                            href={video}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-rose-700 hover:underline dark:text-rose-400"
                          >
                            Video <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSavePdfLink(chapter.id, '');
                        onSaveVideoLink(chapter.id, '');
                      }}
                      aria-label={`Remove custom links for ${chapter.title}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
