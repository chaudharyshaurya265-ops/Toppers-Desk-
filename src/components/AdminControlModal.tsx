import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  FileDown,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  Play,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ClassLevel, SubjectKey } from '../types/study';
import { CURRICULUM, findChapterById } from '../data/syllabus';
import { sanitizeExternalUrl } from '../lib/contentCache';
import {
  deleteAdminChapterLinks,
  fetchAdminDashboard,
  fetchAdminStatus,
  loginAdmin,
  logoutAdmin,
  revokeOtherAdminSessions,
  saveAdminChapterLinks,
  setupAdminPasscode,
  updateAdminSettings,
  type AdminAuthMode,
  type AdminDashboardResponse,
  type PublicSiteConfig,
} from '../lib/adminClient';

interface AdminControlModalProps {
  open: boolean;
  onClose: () => void;
  defaultClassLevel: ClassLevel;
  defaultChapterId?: string;
  onPublicConfigUpdated: (config: Partial<PublicSiteConfig>) => void;
  onAuthChange: (authenticated: boolean) => void;
}

export function AdminControlModal({
  open,
  onClose,
  defaultClassLevel,
  defaultChapterId,
  onPublicConfigUpdated,
  onAuthChange,
}: AdminControlModalProps) {
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [mode, setMode] = useState<AdminAuthMode>('env');
  const [authenticated, setAuthenticated] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);

  // Auth form fields
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Settings fields
  const [announcementText, setAnnouncementText] = useState('');
  const [announcementActive, setAnnouncementActive] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [aiTutorEnabled, setAiTutorEnabled] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState('');
  const [settingsError, setSettingsError] = useState('');

  // Chapter links fields
  const [classId, setClassId] = useState<ClassLevel>(defaultClassLevel);
  const subjects = CURRICULUM[classId].subjects;
  const [subjectKey, setSubjectKey] = useState<SubjectKey>(subjects[0].meta.key);
  const selectedSubject = subjects.find((s) => s.meta.key === subjectKey) || subjects[0];
  const [chapterId, setChapterId] = useState<string>(
    defaultChapterId || selectedSubject.chapters[0]?.id || '',
  );
  const [pdfInput, setPdfInput] = useState('');
  const [videoInput, setVideoInput] = useState('');
  const [savingLinks, setSavingLinks] = useState(false);
  const [linksNotice, setLinksNotice] = useState('');
  const [linksError, setLinksError] = useState('');

  function applyDashboardState(data: AdminDashboardResponse) {
    setDashboard(data);
    setMode(data.mode);
    setAnnouncementText(data.announcement.message);
    setAnnouncementActive(data.announcement.active);
    setMaintenanceMode(data.maintenanceMode);
    setAiTutorEnabled(data.aiTutorEnabled);
    onPublicConfigUpdated({
      announcement: data.announcement,
      maintenanceMode: data.maintenanceMode,
      aiTutorEnabled: data.aiTutorEnabled,
      customPdfLinks: data.customPdfLinks,
      customVideoLinks: data.customVideoLinks,
    });
  }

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
    setAuthError('');
    setSettingsError('');
    setSettingsNotice('');
    setLinksError('');
    setLinksNotice('');

    let cancelled = false;
    setLoadingStatus(true);
    fetchAdminStatus()
      .then(async (status) => {
        if (cancelled) return;
        setMode(status.mode);
        setAuthenticated(status.authenticated);
        onAuthChange(status.authenticated);
        if (status.authenticated) {
          const data = await fetchAdminDashboard();
          if (!cancelled) applyDashboardState(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setAuthError(err instanceof Error ? err.message : 'Unable to check admin status.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStatus(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultClassLevel, defaultChapterId]);

  useEffect(() => {
    if (!dashboard) return;
    setPdfInput(dashboard.customPdfLinks[chapterId] || '');
    setVideoInput(dashboard.customVideoLinks[chapterId] || '');
    setLinksError('');
    setLinksNotice('');
  }, [chapterId, dashboard]);

  const attachedEntries = useMemo(() => {
    if (!dashboard) return [];
    const ids = new Set([
      ...Object.keys(dashboard.customPdfLinks),
      ...Object.keys(dashboard.customVideoLinks),
    ]);
    return Array.from(ids)
      .map((id) => {
        const ch = findChapterById(id);
        if (!ch) return null;
        return {
          chapter: ch,
          pdf: dashboard.customPdfLinks[id] || '',
          video: dashboard.customVideoLinks[id] || '',
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [dashboard]);

  if (!open) return null;

  async function handleSetupSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (passcode.trim().length < 8) {
      setAuthError('Please choose a passcode of at least 8 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setAuthError('Passcodes do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      await setupAdminPasscode(passcode);
      setPasscode('');
      setConfirmPasscode('');
      setAuthenticated(true);
      onAuthChange(true);
      const data = await fetchAdminDashboard();
      applyDashboardState(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not set up admin passcode.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (!passcode.trim()) {
      setAuthError('Enter your admin passcode.');
      return;
    }
    setAuthSubmitting(true);
    try {
      await loginAdmin(passcode);
      setPasscode('');
      setAuthenticated(true);
      onAuthChange(true);
      const data = await fetchAdminDashboard();
      applyDashboardState(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid admin passcode.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    await logoutAdmin();
    setAuthenticated(false);
    setDashboard(null);
    setPasscode('');
    onAuthChange(false);
  }

  async function handleSaveSettings() {
    setSavingSettings(true);
    setSettingsError('');
    setSettingsNotice('');
    try {
      const updated = await updateAdminSettings({
        announcement: {
          message: announcementText.trim(),
          active: announcementActive && announcementText.trim().length > 0,
        },
        maintenanceMode,
        aiTutorEnabled,
      });
      applyDashboardState(updated);
      setSettingsNotice('Platform settings saved and live for all students.');
      setTimeout(() => setSettingsNotice(''), 2800);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save settings.';
      setSettingsError(msg);
      if (msg.toLowerCase().includes('sign-in required')) {
        setAuthenticated(false);
        setDashboard(null);
        onAuthChange(false);
      }
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSaveLinks() {
    const rawPdf = pdfInput.trim();
    const rawVid = videoInput.trim();
    const cleanPdf = rawPdf ? sanitizeExternalUrl(rawPdf) : '';
    const cleanVid = rawVid ? sanitizeExternalUrl(rawVid) : '';

    if (rawPdf && !cleanPdf) {
      setLinksError('PDF Note Link must start with https:// or http://.');
      return;
    }
    if (rawVid && !cleanVid) {
      setLinksError('YouTube Lecture URL must start with https:// or http://.');
      return;
    }

    setSavingLinks(true);
    setLinksError('');
    setLinksNotice('');
    try {
      const res = await saveAdminChapterLinks({
        chapterId,
        pdfUrl: cleanPdf,
        videoUrl: cleanVid,
      });
      setDashboard((prev) =>
        prev
          ? {
              ...prev,
              customPdfLinks: res.customPdfLinks,
              customVideoLinks: res.customVideoLinks,
            }
          : prev,
      );
      onPublicConfigUpdated({
        customPdfLinks: res.customPdfLinks,
        customVideoLinks: res.customVideoLinks,
      });
      setLinksNotice('Chapter links published live for all students.');
      setTimeout(() => setLinksNotice(''), 2800);
    } catch (err) {
      setLinksError(err instanceof Error ? err.message : 'Unable to save chapter links.');
    } finally {
      setSavingLinks(false);
    }
  }

  async function handleDeleteLinks(targetChapterId: string) {
    setLinksError('');
    try {
      const res = await deleteAdminChapterLinks(targetChapterId);
      setDashboard((prev) =>
        prev
          ? {
              ...prev,
              customPdfLinks: res.customPdfLinks,
              customVideoLinks: res.customVideoLinks,
            }
          : prev,
      );
      onPublicConfigUpdated({
        customPdfLinks: res.customPdfLinks,
        customVideoLinks: res.customVideoLinks,
      });
    } catch (err) {
      setLinksError(err instanceof Error ? err.message : 'Unable to remove chapter links.');
    }
  }

  async function handleRevokeOtherSessions() {
    setSettingsError('');
    try {
      const res = await revokeOtherAdminSessions();
      setDashboard((prev) => (prev ? { ...prev, activeSessions: res.activeSessions } : prev));
      setSettingsNotice('All other admin sessions were signed out.');
      setTimeout(() => setSettingsNotice(''), 2800);
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : 'Unable to revoke sessions.');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-control-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm ${
                authenticated
                  ? 'bg-gradient-to-br from-emerald-600 to-teal-600'
                  : 'bg-gradient-to-br from-slate-800 to-slate-950 dark:from-indigo-600 dark:to-violet-600'
              }`}
            >
              {authenticated ? (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Lock className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2
                id="admin-control-title"
                className="text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                Admin Control
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {authenticated
                  ? 'Unlocked · Changes apply server-side for all Toppers Desk students.'
                  : 'Restricted area · Verified server-side access for administrators only.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {authenticated && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lock</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin control"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="study-scroll max-h-[76vh] overflow-y-auto p-6">
          {loadingStatus ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600" aria-hidden="true" />
              <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                Checking admin access…
              </p>
            </div>
          ) : !authenticated && mode === 'setup_required' ? (
            <form onSubmit={handleSetupSubmit} className="space-y-5">
              <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 text-xs text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/35 dark:text-indigo-200">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">First-Run Admin Setup</p>
                    <p className="mt-1 leading-relaxed text-indigo-800/90 dark:text-indigo-200/80">
                      No <code className="rounded bg-indigo-100 px-1 py-0.5 font-mono text-[11px] dark:bg-indigo-900/60">ADMIN_PASSCODE</code> secret is configured yet. Claim the admin panel now by creating a strong passcode (hashed on the server). For permanent production hosting, add <code className="rounded bg-indigo-100 px-1 py-0.5 font-mono text-[11px] dark:bg-indigo-900/60">ADMIN_PASSCODE</code> in Settings → Secrets, which always overrides this setup passcode.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-setup-passcode"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  New Admin Passcode (min 8 characters)
                </label>
                <input
                  id="admin-setup-passcode"
                  type="password"
                  autoComplete="new-password"
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    setAuthError('');
                  }}
                  placeholder="Enter a strong passcode"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-setup-confirm"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Confirm Passcode
                </label>
                <input
                  id="admin-setup-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPasscode}
                  onChange={(e) => {
                    setConfirmPasscode(e.target.value);
                    setAuthError('');
                  }}
                  placeholder="Re-enter passcode"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              {authError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-600 px-5 text-sm font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
              >
                {authSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Securing Admin Access…</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Claim &amp; Unlock Admin Control</span>
                  </>
                )}
              </button>
            </form>
          ) : !authenticated ? (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                Enter your administrator passcode to unlock live announcements, AI controls, and chapter PDF/video link publishing.
              </div>

              <div>
                <label
                  htmlFor="admin-login-passcode"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Admin Passcode
                </label>
                <input
                  id="admin-login-passcode"
                  type="password"
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    setAuthError('');
                  }}
                  placeholder="Enter admin passcode"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              {authError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-slate-900 to-slate-800 px-5 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-60 dark:from-indigo-600 dark:to-violet-600"
              >
                {authSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Verifying…</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span>Unlock Admin Control</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              {/* Overview Stats */}
              {dashboard && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Published Chapter Links
                    </div>
                    <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
                      {attachedEntries.length}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      AI Engine Status
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-50">
                      {dashboard.aiTutorEnabled ? (
                        <span className="text-emerald-700 dark:text-emerald-400">Active</span>
                      ) : (
                        <span className="text-amber-700 dark:text-amber-400">Paused</span>
                      )}
                      <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                        {dashboard.hasGeminiKey ? '· Key ready' : '· No key'}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Active Admin Sessions
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
                        {dashboard.activeSessions}
                      </span>
                      {dashboard.activeSessions > 1 && (
                        <button
                          type="button"
                          onClick={() => void handleRevokeOtherSessions()}
                          className="text-[11px] font-semibold text-indigo-700 hover:underline dark:text-indigo-400"
                        >
                          Sign out others
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Platform Controls */}
              <div className="space-y-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    Platform Controls
                  </h3>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="admin-announcement"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Live Student Announcement Banner
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={announcementActive}
                        onChange={(e) => setAnnouncementActive(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                      />
                      <span>Show banner</span>
                    </label>
                  </div>
                  <input
                    id="admin-announcement"
                    type="text"
                    maxLength={280}
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="e.g., Pre-Board Mock Marathon starts Friday at 5 PM!"
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                    <input
                      type="checkbox"
                      checked={aiTutorEnabled}
                      onChange={(e) => setAiTutorEnabled(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-emerald-600"
                    />
                    <span>
                      <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                        AI Study Tools Enabled
                      </span>
                      <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">
                        Server-enforced switch for Tutor, Viva, Mock Tests &amp; Q&amp;A.
                      </span>
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                    <input
                      type="checkbox"
                      checked={maintenanceMode}
                      onChange={(e) => setMaintenanceMode(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-amber-600"
                    />
                    <span>
                      <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                        Maintenance Notice
                      </span>
                      <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">
                        Shows a friendly update notice at the top of student pages.
                      </span>
                    </span>
                  </label>
                </div>

                {settingsError && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
                    {settingsError}
                  </p>
                )}
                {settingsNotice && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
                    {settingsNotice}
                  </p>
                )}

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => void handleSaveSettings()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-600 px-4 text-xs font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
                  >
                    {savingSettings ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Save Platform Settings</span>
                  </button>
                </div>
              </div>

              {/* Chapter PDF & Video Link Manager */}
              <div className="space-y-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    Chapter PDF &amp; Video Links
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Attach verified Google Drive PDF notes or YouTube lecture links that appear for students.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="adm-class"
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                    >
                      Class
                    </label>
                    <select
                      id="adm-class"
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
                      htmlFor="adm-subject"
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                    >
                      Subject
                    </label>
                    <select
                      id="adm-subject"
                      value={selectedSubject.meta.key}
                      onChange={(e) => {
                        const nextKey = e.target.value as SubjectKey;
                        const subj = CURRICULUM[classId].subjects.find(
                          (s) => s.meta.key === nextKey,
                        );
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
                      htmlFor="adm-chapter"
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                    >
                      Chapter
                    </label>
                    <select
                      id="adm-chapter"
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

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="adm-pdf-url"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <FileDown className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      <span>Custom PDF Note Link</span>
                    </label>
                    <input
                      id="adm-pdf-url"
                      type="url"
                      value={pdfInput}
                      onChange={(e) => {
                        setPdfInput(e.target.value);
                        setLinksError('');
                      }}
                      placeholder="https://drive.google.com/file/d/..."
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="adm-video-url"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <Play className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                      <span>Custom YouTube Lecture URL</span>
                    </label>
                    <input
                      id="adm-video-url"
                      type="url"
                      value={videoInput}
                      onChange={(e) => {
                        setVideoInput(e.target.value);
                        setLinksError('');
                      }}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>

                {linksError && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-200">
                    {linksError}
                  </p>
                )}
                {linksNotice && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
                    {linksNotice}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingLinks}
                    onClick={() => void handleSaveLinks()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-600 px-4 text-xs font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
                  >
                    {savingLinks ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Publish Chapter Links</span>
                  </button>
                </div>

                {attachedEntries.length > 0 && (
                  <ul className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {attachedEntries.map(({ chapter, pdf, video }) => (
                      <li
                        key={chapter.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-slate-900 dark:text-slate-100">
                            Class {chapter.classLevel} · {chapter.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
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
                          onClick={() => void handleDeleteLinks(chapter.id)}
                          aria-label={`Remove links for ${chapter.title}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {mode === 'claimed' && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-[11px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Running on your claimed setup passcode. Set <code className="font-mono font-semibold">ADMIN_PASSCODE</code> in Settings → Secrets before sharing or deploying so it persists across restarts.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
