export interface AdminAnnouncement {
  message: string;
  active: boolean;
  updatedAt: string | null;
}

export interface PublicSiteConfig {
  announcement: AdminAnnouncement;
  customPdfLinks: Record<string, string>;
  customVideoLinks: Record<string, string>;
  maintenanceMode: boolean;
  aiTutorEnabled: boolean;
}

export type AdminAuthMode = 'env' | 'claimed' | 'setup_required';

export interface AdminStatusResponse {
  mode: AdminAuthMode;
  authenticated: boolean;
  sessionExpiresAt?: string;
}

export interface AdminAuthResult {
  token: string;
  expiresAt: string;
  mode: AdminAuthMode;
}

export interface AdminDashboardResponse {
  mode: AdminAuthMode;
  aiModel: string;
  hasGeminiKey: boolean;
  activeSessions: number;
  announcement: AdminAnnouncement;
  maintenanceMode: boolean;
  aiTutorEnabled: boolean;
  customPdfLinks: Record<string, string>;
  customVideoLinks: Record<string, string>;
}

// Keep admin session token strictly in JS memory (never in localStorage or sessionStorage).
let inMemoryAdminToken = '';

export function getAdminToken(): string {
  return inMemoryAdminToken;
}

export function setAdminToken(token: string): void {
  inMemoryAdminToken = token;
}

export function clearAdminToken(): void {
  inMemoryAdminToken = '';
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  includeAuth = false,
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (includeAuth && inMemoryAdminToken) {
    headers['Authorization'] = `Bearer ${inMemoryAdminToken}`;
  }

  let res: Response;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    throw new Error('Network error while reaching the Toppers Desk server.');
  }

  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && includeAuth) {
      inMemoryAdminToken = '';
    }
    const serverMsg =
      data && typeof data.error === 'string' && data.error.trim()
        ? data.error.trim()
        : `Request failed (HTTP ${res.status}).`;
    throw new Error(serverMsg);
  }

  return (data ?? {}) as T;
}

export function fetchPublicConfig(): Promise<PublicSiteConfig> {
  return requestJson<PublicSiteConfig>('/api/config/public', { method: 'GET' }, false);
}

export function fetchAdminStatus(): Promise<AdminStatusResponse> {
  return requestJson<AdminStatusResponse>('/api/admin/status', { method: 'GET' }, true);
}

export async function setupAdminPasscode(passcode: string): Promise<AdminAuthResult> {
  const result = await requestJson<AdminAuthResult>(
    '/api/admin/setup',
    {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    },
    false,
  );
  inMemoryAdminToken = result.token;
  return result;
}

export async function loginAdmin(passcode: string): Promise<AdminAuthResult> {
  const result = await requestJson<AdminAuthResult>(
    '/api/admin/login',
    {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    },
    false,
  );
  inMemoryAdminToken = result.token;
  return result;
}

export async function logoutAdmin(): Promise<void> {
  try {
    if (inMemoryAdminToken) {
      await requestJson<{ ok: boolean }>('/api/admin/logout', { method: 'POST' }, true);
    }
  } finally {
    inMemoryAdminToken = '';
  }
}

export function fetchAdminDashboard(): Promise<AdminDashboardResponse> {
  return requestJson<AdminDashboardResponse>('/api/admin/dashboard', { method: 'GET' }, true);
}

export function updateAdminSettings(payload: {
  announcement?: { message: string; active: boolean };
  maintenanceMode?: boolean;
  aiTutorEnabled?: boolean;
}): Promise<AdminDashboardResponse> {
  return requestJson<AdminDashboardResponse>(
    '/api/admin/settings',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  );
}

export function saveAdminChapterLinks(payload: {
  chapterId: string;
  pdfUrl: string;
  videoUrl: string;
}): Promise<{ ok: boolean; customPdfLinks: Record<string, string>; customVideoLinks: Record<string, string> }> {
  return requestJson(
    '/api/admin/chapter-links',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  );
}

export function deleteAdminChapterLinks(
  chapterId: string,
): Promise<{ ok: boolean; customPdfLinks: Record<string, string>; customVideoLinks: Record<string, string> }> {
  return requestJson(
    `/api/admin/chapter-links/${encodeURIComponent(chapterId)}`,
    { method: 'DELETE' },
    true,
  );
}

export function revokeOtherAdminSessions(): Promise<{ ok: boolean; activeSessions: number }> {
  return requestJson('/api/admin/revoke-other-sessions', { method: 'POST' }, true);
}
