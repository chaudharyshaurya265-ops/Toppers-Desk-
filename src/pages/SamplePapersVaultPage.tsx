import { ExternalLink, FileDown } from 'lucide-react';
import {
  CBSE_ACADEMIC_URL,
  CBSE_SQP_URL,
  CBSE_SQP_XII_URL,
  NCERT_PORTAL_URL,
} from '../lib/constants';

const PAPER_GROUPS = [
  {
    title: 'Class 10 Board Sample Papers (2025–26)',
    description: 'Official CBSE Sample Question Papers and step-wise Marking Schemes.',
    portalUrl: CBSE_SQP_URL,
    items: [
      { subject: 'Mathematics (Standard & Basic)', maxMarks: 80, duration: '3 Hours' },
      { subject: 'Science (Physics, Chemistry & Biology)', maxMarks: 80, duration: '3 Hours' },
      { subject: 'Social Science (History, Geo, Civics, Eco)', maxMarks: 80, duration: '3 Hours' },
      { subject: 'English Language & Literature', maxMarks: 80, duration: '3 Hours' },
      { subject: 'Hindi Course A & Course B', maxMarks: 80, duration: '3 Hours' },
    ],
  },
  {
    title: 'Class 12 Senior Secondary Sample Papers (2025–26)',
    description: 'Latest competency-heavy paper blueprints for PCMB, English & Hindi.',
    portalUrl: CBSE_SQP_XII_URL,
    items: [
      { subject: 'Physics (Theory)', maxMarks: 70, duration: '3 Hours' },
      { subject: 'Chemistry (Theory)', maxMarks: 70, duration: '3 Hours' },
      { subject: 'Mathematics', maxMarks: 80, duration: '3 Hours' },
      { subject: 'Biology', maxMarks: 70, duration: '3 Hours' },
      { subject: 'English Core & Hindi Core', maxMarks: 80, duration: '3 Hours' },
    ],
  },
];

export function SamplePapersVaultPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
          Official CBSE Academic Portals
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Full-Length CBSE Sample Papers
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Direct links to official CBSE Sample Question Papers (SQP), Marking Schemes, and NCERT rationalized textbooks.
        </p>
      </header>

      <div className="mt-8 space-y-10">
        {PAPER_GROUPS.map((grp) => (
          <section key={grp.title}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  {grp.title}
                </h2>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  {grp.description}
                </p>
              </div>
              <a
                href={grp.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
              >
                <span>Open Official CBSE Portal</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {grp.items.map((item) => (
                <div
                  key={item.subject}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.subject}
                    </h3>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {item.duration} · Max Marks: {item.maxMarks} · SQP + Marking Scheme
                    </p>
                  </div>
                  <a
                    href={grp.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download PDF</span>
                  </a>
                </div>
              ))}
            </div>
          </section>
        ))}

        {/* Quick NCERT & CBSE Portals */}
        <section className="grid gap-4 sm:grid-cols-2">
          <a
            href={NCERT_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                NCERT Official Textbooks Portal
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                ncert.nic.in/textbook.php
              </p>
            </div>
            <ExternalLink className="h-4 w-4 text-slate-400" />
          </a>

          <a
            href={CBSE_ACADEMIC_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                CBSE Academic Curriculum &amp; Archives
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                cbseacademic.nic.in
              </p>
            </div>
            <ExternalLink className="h-4 w-4 text-slate-400" />
          </a>
        </section>
      </div>
    </main>
  );
}
