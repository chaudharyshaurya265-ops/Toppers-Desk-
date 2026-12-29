import { useState } from 'react';
import { Clock, ExternalLink, Play } from 'lucide-react';
import type { ChapterData, VideoSolution } from '../../types/study';
import { getYoutubeSearchUrl } from '../../lib/constants';

interface VideoClassroomPageProps {
  chapter: ChapterData;
}

export function VideoClassroomPage({ chapter }: VideoClassroomPageProps) {
  const [selectedVideo, setSelectedVideo] = useState<VideoSolution>(chapter.videos[0]);
  const [activeTimestamp, setActiveTimestamp] = useState<string>(
    chapter.videos[0]?.keyTimestamps[0]?.time || '00:00',
  );

  function selectVideo(video: VideoSolution) {
    setSelectedVideo(video);
    setActiveTimestamp(video.keyTimestamps[0]?.time || '00:00');
  }

  const classLabel = `Class ${chapter.classLevel}`;
  const curatedButtons = [
    {
      label: 'Watch One-Shot Revision (Physics Wallah)',
      subtitle: 'Complete chapter one-shot on YouTube',
      href: getYoutubeSearchUrl(
        `Physics Wallah ${classLabel} ${chapter.subjectName} ${chapter.title} One Shot`,
      ),
      accent:
        'border-indigo-200 bg-indigo-50/70 text-indigo-950 hover:border-indigo-400 hover:bg-indigo-50 dark:border-indigo-900/70 dark:bg-indigo-950/35 dark:text-indigo-100 dark:hover:border-indigo-700',
      iconBg: 'bg-indigo-600 text-white dark:bg-indigo-500',
    },
    {
      label: 'Watch Exam Marathon / Notes (Next Toppers)',
      subtitle: 'Rapid board marathon & revision tips',
      href: getYoutubeSearchUrl(
        `Next Toppers ${classLabel} ${chapter.subjectName} ${chapter.title} One Shot`,
      ),
      accent:
        'border-blue-200 bg-blue-50/70 text-blue-950 hover:border-blue-400 hover:bg-blue-50 dark:border-blue-900/70 dark:bg-blue-950/35 dark:text-blue-100 dark:hover:border-blue-700',
      iconBg: 'bg-blue-700 text-white dark:bg-blue-600',
    },
    {
      label: 'Watch NCERT Line-by-Line Solutions',
      subtitle: 'Official textbook exercises explained',
      href: getYoutubeSearchUrl(
        `NCERT Solutions ${classLabel} ${chapter.subjectName} ${chapter.title}`,
      ),
      accent:
        'border-emerald-200 bg-emerald-50/70 text-emerald-950 hover:border-emerald-400 hover:bg-emerald-50 dark:border-emerald-900/70 dark:bg-emerald-950/35 dark:text-emerald-100 dark:hover:border-emerald-700',
      iconBg: 'bg-emerald-600 text-white dark:bg-emerald-500',
    },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
          Page 5B · Theater Video Classroom
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
          {chapter.title} — Video Lectures &amp; Walkthroughs
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Topic-wise lectures, curated free one-shot revisions, and timestamped NCERT exercise solutions.
        </p>
      </header>

      {/* Custom Owner-Attached Video Lecture */}
      {chapter.customVideoUrl && (
        <section className="mt-6 rounded-2xl border border-fuchsia-200 bg-gradient-to-r from-fuchsia-50 via-indigo-50 to-blue-50 p-4 sm:p-5 dark:border-fuchsia-900/60 dark:from-fuchsia-950/35 dark:via-indigo-950/35 dark:to-blue-950/30">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-600 to-indigo-600 text-white shadow-sm">
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  Featured Custom Video Lecture
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Hand-picked lecture link added for {chapter.title}.
                </p>
              </div>
            </div>
            <a
              href={chapter.customVideoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:brightness-105"
            >
              <span>Open Custom Lecture</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>
      )}

      {/* Curated Free YouTube One-Shot Quick-Launch Buttons */}
      <section className="mt-6" aria-labelledby="curated-oneshots-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="curated-oneshots-heading"
            className="text-sm font-bold text-slate-900 dark:text-slate-100"
          >
            Quick-Launch Free YouTube One-Shot Lectures
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Opens official YouTube search · 100% copyright-safe
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {curatedButtons.map((btn) => (
            <a
              key={btn.label}
              href={btn.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`group flex items-center gap-3.5 rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-sm ${btn.accent}`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${btn.iconBg}`}
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold leading-snug">{btn.label}</div>
                <div className="mt-0.5 text-[11px] opacity-75">{btn.subtitle}</div>
              </div>
              <ExternalLink
                className="h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>
      </section>

      {selectedVideo && (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-12">
          {/* Theater Video Player */}
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="relative flex aspect-video w-full flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 px-6 text-center text-white">
              <a
                href={getYoutubeSearchUrl(selectedVideo.searchQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-20 w-20 items-center justify-center rounded-full border border-white/25 bg-white/12 backdrop-blur-md transition-transform hover:scale-105 hover:bg-blue-600/80"
                aria-label={`Play ${selectedVideo.title} on YouTube`}
              >
                <Play className="ml-1 h-8 w-8 fill-white text-white" aria-hidden="true" />
              </a>

              <p className="mt-5 text-xs font-semibold tracking-wide text-sky-300">
                {selectedVideo.category} · {selectedVideo.educator}
              </p>
              <h2 className="mt-1.5 max-w-xl text-lg font-bold leading-snug sm:text-xl">
                {selectedVideo.title}
              </h2>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {selectedVideo.duration}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Selected cue: {activeTimestamp}
                </span>
              </div>

              <a
                href={getYoutubeSearchUrl(selectedVideo.searchQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Launch Full Video Lesson</span>
              </a>
            </div>

            <div className="p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                Lesson Overview
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedVideo.summary}
              </p>

              <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Key Timestamps
                </h4>
                <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {selectedVideo.keyTimestamps.map((ts) => (
                    <li key={ts.time}>
                      <button
                        type="button"
                        onClick={() => setActiveTimestamp(ts.time)}
                        className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                          activeTimestamp === ts.time
                            ? 'border-blue-600 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-200'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300'
                        }`}
                      >
                        <span className="font-mono font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                          {ts.time}
                        </span>
                        <span className="line-clamp-1">{ts.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Playlist Sidebar */}
          <aside className="space-y-3 lg:col-span-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Chapter Playlist ({chapter.videos.length})
            </h3>
            {chapter.videos.map((vid, idx) => {
              const active = vid.id === selectedVideo.id;
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => selectVideo(vid)}
                  className={`flex w-full flex-col rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'border-blue-600 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/35'
                      : 'border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                      Lesson {String(idx + 1).padStart(2, '0')} · {vid.category}
                    </span>
                    <span className="font-mono tabular-nums">{vid.duration}</span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
                    {vid.title}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {vid.educator}
                  </div>
                </button>
              );
            })}
          </aside>
        </div>
      )}
    </main>
  );
}
