import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-3.5-flash-lite';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function ensureApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Please check the Secrets panel.',
    });
    return false;
  }
  return true;
}

function sanitizeText(value: unknown, maxLen = 4000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  console.error('[Toppers Desk AI error]:', raw);
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('invalid api key')) {
    return {
      status: 400,
      message: 'Your Gemini API key appears invalid. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API permission denied (403). Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'AI rate limit or quota reached (429). Please wait a few seconds and try again.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: `Gemini model "${MODEL}" was not found (404). ${raw.slice(0, 160)}`,
    };
  }
  if (lower.includes('timeout') || lower.includes('aborted') || lower.includes('etimedout')) {
    return {
      status: 504,
      message: 'The AI took too long to respond (timeout). Please check your connection and retry.',
    };
  }
  if (lower.includes('enotfound') || lower.includes('econnreset') || lower.includes('fetch failed') || lower.includes('network')) {
    return {
      status: 502,
      message: 'Network error while reaching Gemini servers. Please check your connection and retry.',
    };
  }
  const cleanDetail = raw.replace(/\s+/g, ' ').trim().slice(0, 180);
  return {
    status: 500,
    message: cleanDetail
      ? `AI request failed: ${cleanDetail}`
      : 'Unable to reach the AI study assistant right now. Please try again.',
  };
}

function extractOutputText(interaction: {
  output_text?: string;
  steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
}): string {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  if (Array.isArray(interaction?.steps)) {
    const joined = interaction.steps
      .filter((s) => s.type === 'model_output' && Array.isArray(s.content))
      .flatMap((s) => s.content ?? [])
      .filter((c) => c.type === 'text' && typeof c.text === 'string')
      .map((c) => c.text as string)
      .join('')
      .trim();
    if (joined) return joined;
  }
  return '';
}

function parseJsonSafe<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^\uFEFF/, '')
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```/g, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Fallback: extract outermost JSON object or array if model added brief text around it
    const firstObj = cleaned.indexOf('{');
    const lastObj = cleaned.lastIndexOf('}');
    if (firstObj !== -1 && lastObj > firstObj) {
      try {
        return JSON.parse(cleaned.slice(firstObj, lastObj + 1)) as T;
      } catch {
        // Continue to array attempt
      }
    }
    const firstArr = cleaned.indexOf('[');
    const lastArr = cleaned.lastIndexOf(']');
    if (firstArr !== -1 && lastArr > firstArr) {
      try {
        return JSON.parse(cleaned.slice(firstArr, lastArr + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_LOGIN_ATTEMPTS = 8;
const SAFE_CHAPTER_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

type AdminAuthMode = 'env' | 'claimed' | 'setup_required';

interface AdminSession {
  expiresAt: number;
  createdAt: string;
}

interface ClaimedAdminCredential {
  saltHex: string;
  hashHex: string;
  claimedAt: string;
}

interface AdminSiteState {
  announcement: {
    message: string;
    active: boolean;
    updatedAt: string | null;
  };
  maintenanceMode: boolean;
  aiTutorEnabled: boolean;
  customPdfLinks: Record<string, string>;
  customVideoLinks: Record<string, string>;
}

const adminSiteState: AdminSiteState = {
  announcement: {
    message: '',
    active: false,
    updatedAt: null,
  },
  maintenanceMode: false,
  aiTutorEnabled: true,
  customPdfLinks: {},
  customVideoLinks: {},
};

let claimedAdminCredential: ClaimedAdminCredential | null = null;
const adminSessions = new Map<string, AdminSession>();
const failedLoginAttempts = new Map<string, number[]>();

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getAdminAuthMode(): AdminAuthMode {
  if (getEnvAdminPasscode().length > 0) return 'env';
  if (claimedAdminCredential) return 'claimed';
  return 'setup_required';
}

function hashPasscodeScrypt(passcode: string): { saltHex: string; hashHex: string } {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(passcode, salt, 64);
  return {
    saltHex: salt.toString('hex'),
    hashHex: derived.toString('hex'),
  };
}

function verifyClaimedPasscode(passcode: string, cred: ClaimedAdminCredential): boolean {
  const salt = Buffer.from(cred.saltHex, 'hex');
  const expected = Buffer.from(cred.hashHex, 'hex');
  const actual = crypto.scryptSync(passcode, salt, expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function verifyEnvPasscode(input: string, configured: string): boolean {
  const a = crypto.createHash('sha256').update(input, 'utf8').digest();
  const b = crypto.createHash('sha256').update(configured, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, session] of adminSessions.entries()) {
    if (session.expiresAt <= now) {
      adminSessions.delete(token);
    }
  }
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function getValidAdminSession(req: Request): { token: string; session: AdminSession } | null {
  pruneExpiredSessions();
  const token = extractBearerToken(req);
  if (!token) return null;
  const session = adminSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    adminSessions.delete(token);
    return null;
  }
  return { token, session };
}

function issueAdminSession(): { token: string; expiresAt: string } {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAtMs = Date.now() + ADMIN_SESSION_TTL_MS;
  adminSessions.set(token, {
    expiresAt: expiresAtMs,
    createdAt: new Date().toISOString(),
  });
  return {
    token,
    expiresAt: new Date(expiresAtMs).toISOString(),
  };
}

function getClientIpKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

function checkLoginRateLimit(ipKey: string): boolean {
  const now = Date.now();
  const recent = (failedLoginAttempts.get(ipKey) || []).filter((ts) => now - ts < LOGIN_WINDOW_MS);
  failedLoginAttempts.set(ipKey, recent);
  return recent.length < MAX_FAILED_LOGIN_ATTEMPTS;
}

function recordFailedLogin(ipKey: string): void {
  const now = Date.now();
  const recent = (failedLoginAttempts.get(ipKey) || []).filter((ts) => now - ts < LOGIN_WINDOW_MS);
  recent.push(now);
  failedLoginAttempts.set(ipKey, recent);
}

function clearFailedLogins(ipKey: string): void {
  failedLoginAttempts.delete(ipKey);
}

function sanitizeHttpUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.length > 1000) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function buildAdminDashboardPayload() {
  pruneExpiredSessions();
  return {
    mode: getAdminAuthMode(),
    aiModel: MODEL,
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    activeSessions: adminSessions.size,
    announcement: adminSiteState.announcement,
    maintenanceMode: adminSiteState.maintenanceMode,
    aiTutorEnabled: adminSiteState.aiTutorEnabled,
    customPdfLinks: adminSiteState.customPdfLinks,
    customVideoLinks: adminSiteState.customVideoLinks,
  };
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const valid = getValidAdminSession(req);
  if (!valid) {
    res.status(401).json({ error: 'Admin sign-in required. Please unlock Admin Control first.' });
    return;
  }
  next();
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: MODEL });
  });

  // Public site configuration (safe read-only values published by Admin)
  app.get('/api/config/public', (_req: Request, res: Response) => {
    res.json({
      announcement: adminSiteState.announcement,
      maintenanceMode: adminSiteState.maintenanceMode,
      aiTutorEnabled: adminSiteState.aiTutorEnabled,
      customPdfLinks: adminSiteState.customPdfLinks,
      customVideoLinks: adminSiteState.customVideoLinks,
    });
  });

  // Admin auth status check
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const valid = getValidAdminSession(req);
    res.json({
      mode: getAdminAuthMode(),
      authenticated: Boolean(valid),
      sessionExpiresAt: valid ? new Date(valid.session.expiresAt).toISOString() : undefined,
    });
  });

  // One-time first-run admin claim (only available when ADMIN_PASSCODE env is unset and unclaimed)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const mode = getAdminAuthMode();
    if (mode === 'env') {
      res.status(409).json({
        error: 'ADMIN_PASSCODE is already configured in server secrets. Please sign in instead.',
      });
      return;
    }
    if (mode === 'claimed') {
      res.status(409).json({
        error: 'Admin passcode has already been claimed. Please sign in instead.',
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (passcode.trim().length < 8) {
      res.status(400).json({ error: 'Choose an admin passcode of at least 8 characters.' });
      return;
    }
    if (passcode.length > 128) {
      res.status(400).json({ error: 'Passcode must be 128 characters or fewer.' });
      return;
    }

    const { saltHex, hashHex } = hashPasscodeScrypt(passcode);
    claimedAdminCredential = {
      saltHex,
      hashHex,
      claimedAt: new Date().toISOString(),
    };

    const session = issueAdminSession();
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      mode: getAdminAuthMode(),
    });
  });

  // Admin login (rate-limited, timing-safe comparison)
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const mode = getAdminAuthMode();
    if (mode === 'setup_required') {
      res.status(409).json({
        error: 'Admin passcode has not been set up yet. Complete first-run setup first.',
      });
      return;
    }

    const ipKey = getClientIpKey(req);
    if (!checkLoginRateLimit(ipKey)) {
      res.status(429).json({
        error: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.',
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (!passcode || passcode.length > 128) {
      recordFailedLogin(ipKey);
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    let ok = false;
    const envPass = getEnvAdminPasscode();
    if (envPass.length > 0) {
      ok = verifyEnvPasscode(passcode, envPass);
    } else if (claimedAdminCredential) {
      ok = verifyClaimedPasscode(passcode, claimedAdminCredential);
    }

    if (!ok) {
      recordFailedLogin(ipKey);
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    clearFailedLogins(ipKey);
    const session = issueAdminSession();
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      mode: getAdminAuthMode(),
    });
  });

  // Admin logout (revokes current session token)
  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      adminSessions.delete(token);
    }
    res.json({ ok: true });
  });

  // Protected: Admin dashboard snapshot
  app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
    res.json(buildAdminDashboardPayload());
  });

  // Protected: Update platform controls (announcement, maintenance banner, AI toggle)
  app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    if (req.body?.announcement && typeof req.body.announcement === 'object') {
      const msg = sanitizeText(req.body.announcement.message, 280);
      const active = Boolean(req.body.announcement.active) && msg.length > 0;
      adminSiteState.announcement = {
        message: msg,
        active,
        updatedAt: new Date().toISOString(),
      };
    }
    if (typeof req.body?.maintenanceMode === 'boolean') {
      adminSiteState.maintenanceMode = req.body.maintenanceMode;
    }
    if (typeof req.body?.aiTutorEnabled === 'boolean') {
      adminSiteState.aiTutorEnabled = req.body.aiTutorEnabled;
    }
    res.json(buildAdminDashboardPayload());
  });

  // Protected: Save/update admin-published PDF & Video links for a chapter
  app.put('/api/admin/chapter-links', requireAdmin, (req: Request, res: Response) => {
    const chapterId = sanitizeText(req.body?.chapterId, 80);
    if (!SAFE_CHAPTER_ID_RE.test(chapterId)) {
      res.status(400).json({ error: 'Invalid chapter ID.' });
      return;
    }

    const rawPdf = typeof req.body?.pdfUrl === 'string' ? req.body.pdfUrl.trim() : '';
    const rawVid = typeof req.body?.videoUrl === 'string' ? req.body.videoUrl.trim() : '';
    const cleanPdf = rawPdf ? sanitizeHttpUrl(rawPdf) : '';
    const cleanVid = rawVid ? sanitizeHttpUrl(rawVid) : '';

    if (rawPdf && !cleanPdf) {
      res.status(400).json({ error: 'PDF Note Link must start with https:// or http://.' });
      return;
    }
    if (rawVid && !cleanVid) {
      res.status(400).json({ error: 'YouTube Lecture URL must start with https:// or http://.' });
      return;
    }

    if (cleanPdf) {
      adminSiteState.customPdfLinks[chapterId] = cleanPdf;
    } else {
      delete adminSiteState.customPdfLinks[chapterId];
    }

    if (cleanVid) {
      adminSiteState.customVideoLinks[chapterId] = cleanVid;
    } else {
      delete adminSiteState.customVideoLinks[chapterId];
    }

    res.json({
      ok: true,
      customPdfLinks: adminSiteState.customPdfLinks,
      customVideoLinks: adminSiteState.customVideoLinks,
    });
  });

  // Protected: Delete admin-published links for a chapter
  app.delete('/api/admin/chapter-links/:chapterId', requireAdmin, (req: Request, res: Response) => {
    const chapterId = sanitizeText(req.params.chapterId, 80);
    if (!SAFE_CHAPTER_ID_RE.test(chapterId)) {
      res.status(400).json({ error: 'Invalid chapter ID.' });
      return;
    }
    delete adminSiteState.customPdfLinks[chapterId];
    delete adminSiteState.customVideoLinks[chapterId];
    res.json({
      ok: true,
      customPdfLinks: adminSiteState.customPdfLinks,
      customVideoLinks: adminSiteState.customVideoLinks,
    });
  });

  // Protected: Revoke all other active admin sessions
  app.post('/api/admin/revoke-other-sessions', requireAdmin, (req: Request, res: Response) => {
    const currentToken = extractBearerToken(req);
    for (const token of Array.from(adminSessions.keys())) {
      if (token !== currentToken) {
        adminSessions.delete(token);
      }
    }
    res.json({ ok: true, activeSessions: adminSessions.size });
  });

  // Enforce Admin AI toggle on all Gemini endpoints
  app.use('/api/ai', (_req: Request, res: Response, next: NextFunction) => {
    if (!adminSiteState.aiTutorEnabled) {
      res.status(503).json({
        error: 'AI study tools are temporarily paused by the administrator. Please check back soon.',
      });
      return;
    }
    next();
  });

  // 1. Generate Fresh CBSE-Pattern Mock Test
  app.post('/api/ai/mock-test', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const classLevel = sanitizeText(req.body?.classLevel, 40) || 'Class 10';
    const subject = sanitizeText(req.body?.subject, 80) || 'Science';
    const chapter = sanitizeText(req.body?.chapter, 160);
    const topics = Array.isArray(req.body?.topics)
      ? req.body.topics.slice(0, 8).map((t: unknown) => sanitizeText(t, 100)).filter(Boolean)
      : [];
    const difficulty = sanitizeText(req.body?.difficulty, 30) || 'Board Level';
    const countRaw = Number(req.body?.count);
    const count = Number.isFinite(countRaw) ? Math.min(Math.max(Math.round(countRaw), 3), 8) : 5;

    if (!chapter) {
      res.status(400).json({ error: 'Chapter title is required.' });
      return;
    }

    const schema = {
      type: 'object',
      properties: {
        title: { type: 'string' },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              question: { type: 'string' },
              options: {
                type: 'array',
                items: { type: 'string' },
              },
              correctIndex: { type: 'integer' },
              explanation: { type: 'string' },
              marks: { type: 'integer' },
              questionType: { type: 'string' },
              topic: { type: 'string' },
              difficulty: { type: 'string' },
            },
            required: [
              'id',
              'question',
              'options',
              'correctIndex',
              'explanation',
              'marks',
              'questionType',
              'topic',
              'difficulty',
            ],
          },
        },
      },
      required: ['title', 'questions'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        store: false,
        system_instruction:
          'You are a senior CBSE Board paper setter specializing in NCERT-aligned competency-based assessments. ' +
          'Generate accurate, unambiguous, factually verified multiple-choice questions strictly from the requested chapter syllabus. ' +
          'Mix direct concept MCQs, Assertion-Reason questions, and Case/Application-based MCQs. ' +
          'Every question MUST have exactly 4 distinct options, and correctIndex must be 0, 1, 2, or 3. ' +
          'Explanations must be concise, step-by-step, and cite exact NCERT formulas, definitions, or reasoning.',
        input: `Generate ${count} fresh CBSE ${classLevel} ${subject} mock test questions for the chapter "${chapter}".` +
          (topics.length ? ` Focus topics: ${topics.join(', ')}.` : '') +
          ` Difficulty target: ${difficulty}. Include at least 1 Assertion-Reason and 1 competency/application question.`,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const parsed = parseJsonSafe<{
        title: string;
        questions: Array<{
          id: string;
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
          marks: number;
          questionType: string;
          topic: string;
          difficulty: string;
        }>;
      }>(extractOutputText(interaction));

      if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        res.status(502).json({ error: 'Received an unexpected response format. Please try generating again.' });
        return;
      }

      const normalized = parsed.questions.slice(0, count).map((q, idx) => {
        const opts = Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [];
        const safeCorrect =
          typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < opts.length
            ? q.correctIndex
            : 0;
        return {
          id: q.id || `ai-q-${Date.now()}-${idx}`,
          question: String(q.question || ''),
          options: opts.length === 4 ? opts : [...opts, 'None of the above'].slice(0, 4),
          correctIndex: safeCorrect,
          explanation: String(q.explanation || 'Refer to NCERT textbook explanation for this concept.'),
          marks: q.marks === 2 ? 2 : 1,
          questionType: String(q.questionType || 'MCQ'),
          topic: String(q.topic || chapter),
          difficulty: String(q.difficulty || difficulty),
        };
      });

      res.json({
        title: parsed.title || `${chapter} — Fresh Board Mock Test`,
        questions: normalized,
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 2. Generate AI Oral Viva Question
  app.post('/api/ai/viva-question', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const classLevel = sanitizeText(req.body?.classLevel, 40) || 'Class 10';
    const subject = sanitizeText(req.body?.subject, 80) || 'Science';
    const chapter = sanitizeText(req.body?.chapter, 160);
    const studentName = sanitizeText(req.body?.studentName, 60);
    const ageNum = Number(req.body?.studentAge);
    const studentAge = Number.isFinite(ageNum) && ageNum >= 10 && ageNum <= 25 ? Math.round(ageNum) : null;
    const previousQuestions = Array.isArray(req.body?.previousQuestions)
      ? req.body.previousQuestions.slice(0, 8).map((q: unknown) => sanitizeText(q, 240)).filter(Boolean)
      : [];

    if (!chapter) {
      res.status(400).json({ error: 'Chapter title is required.' });
      return;
    }

    const personaLine = studentName
      ? `Address the student warmly by name (${studentName}${studentAge ? `, age ${studentAge}` : ''}) in spokenPrompt and calibrate tone/vocabulary naturally for a ${studentAge ? `${studentAge}-year-old` : classLevel} CBSE student.`
      : '';

    const schema = {
      type: 'object',
      properties: {
        question: { type: 'string' },
        spokenPrompt: { type: 'string' },
        topic: { type: 'string' },
        marks: { type: 'integer' },
        expectedKeywords: {
          type: 'array',
          items: { type: 'string' },
        },
        hint: { type: 'string' },
      },
      required: ['question', 'spokenPrompt', 'topic', 'marks', 'expectedKeywords', 'hint'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        store: false,
        system_instruction:
          'You are an encouraging yet rigorous CBSE external board viva examiner. ' +
          'Ask one clear, speakable oral question that a student can answer aloud in 20–45 seconds. ' +
          'Avoid complex multi-part numerical tables. Focus on definitions, laws, conceptual reasoning, real-life applications, or short derivations from NCERT. ' +
          `Keep spokenPrompt warm, natural, and concise for Text-to-Speech. ${personaLine}`,
        input:
          `Ask a fresh oral viva question for ${classLevel} ${subject}, chapter "${chapter}".` +
          (previousQuestions.length
            ? ` Do NOT repeat these already-asked questions: ${previousQuestions.join(' | ')}`
            : ''),
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const parsed = parseJsonSafe<{
        question: string;
        spokenPrompt: string;
        topic: string;
        marks: number;
        expectedKeywords: string[];
        hint: string;
      }>(extractOutputText(interaction));

      if (!parsed || !parsed.question) {
        res.status(502).json({ error: 'Could not generate a viva question right now.' });
        return;
      }

      res.json({
        question: String(parsed.question),
        spokenPrompt: String(parsed.spokenPrompt || parsed.question),
        topic: String(parsed.topic || chapter),
        marks: parsed.marks >= 2 && parsed.marks <= 5 ? Math.round(parsed.marks) : 3,
        expectedKeywords: Array.isArray(parsed.expectedKeywords)
          ? parsed.expectedKeywords.slice(0, 6).map(String)
          : [],
        hint: String(parsed.hint || 'Recall the core NCERT definition and give one clear example.'),
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 3. Evaluate Spoken/Typed Oral Viva Answer
  app.post('/api/ai/viva-evaluate', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const classLevel = sanitizeText(req.body?.classLevel, 40) || 'Class 10';
    const subject = sanitizeText(req.body?.subject, 80) || 'Science';
    const chapter = sanitizeText(req.body?.chapter, 160);
    const question = sanitizeText(req.body?.question, 800);
    const answer = sanitizeText(req.body?.answer, 2500);
    const studentName = sanitizeText(req.body?.studentName, 60);
    const ageNum = Number(req.body?.studentAge);
    const studentAge = Number.isFinite(ageNum) && ageNum >= 10 && ageNum <= 25 ? Math.round(ageNum) : null;
    const expectedKeywords = Array.isArray(req.body?.expectedKeywords)
      ? req.body.expectedKeywords.slice(0, 8).map((k: unknown) => sanitizeText(k, 80)).filter(Boolean)
      : [];

    if (!chapter || !question || !answer) {
      res.status(400).json({ error: 'Question and student answer are required.' });
      return;
    }

    const evalPersona = studentName
      ? `Address ${studentName}${studentAge ? ` (age ${studentAge})` : ''} warmly in spokenFeedback and calibrate mentoring tone naturally for their age and class.`
      : '';

    const schema = {
      type: 'object',
      properties: {
        score: { type: 'number' },
        maxMarks: { type: 'integer' },
        verdict: { type: 'string' },
        feedback: { type: 'string' },
        spokenFeedback: { type: 'string' },
        strengths: { type: 'array', items: { type: 'string' } },
        missingKeywords: { type: 'array', items: { type: 'string' } },
        mistakes: { type: 'array', items: { type: 'string' } },
        idealAnswer: { type: 'string' },
      },
      required: [
        'score',
        'maxMarks',
        'verdict',
        'feedback',
        'spokenFeedback',
        'strengths',
        'missingKeywords',
        'mistakes',
        'idealAnswer',
      ],
    };

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        store: false,
        system_instruction:
          'You are a CBSE Board Oral Viva Examiner evaluating a student answer transcribed from speech (so ignore minor speech-to-text typos or filler words like "um"/"uh"). ' +
          'Evaluate conceptual accuracy strictly against NCERT curriculum. Be fair, encouraging, and specific. ' +
          `Point out exact missing NCERT keywords and misconceptions, provide a concise ideal board-exam answer, and keep spokenFeedback natural and conversational for Text-to-Speech (under 45 words). ${evalPersona}`,
        input:
          `Class & Subject: ${classLevel} ${subject}\n` +
          `Chapter: ${chapter}\n` +
          `Viva Question: ${question}\n` +
          (expectedKeywords.length ? `Key NCERT terms to check: ${expectedKeywords.join(', ')}\n` : '') +
          `Student's Answer (possibly speech-transcribed): "${answer}"\n\n` +
          `Grade out of 5 marks (score can be in 0.5 increments).`,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const parsed = parseJsonSafe<{
        score: number;
        maxMarks: number;
        verdict: string;
        feedback: string;
        spokenFeedback: string;
        strengths: string[];
        missingKeywords: string[];
        mistakes: string[];
        idealAnswer: string;
      }>(extractOutputText(interaction));

      if (!parsed || typeof parsed.score !== 'number') {
        res.status(502).json({ error: 'Could not evaluate the answer right now. Please try again.' });
        return;
      }

      const maxMarks = 5;
      const safeScore = Math.max(0, Math.min(maxMarks, Math.round(parsed.score * 2) / 2));

      res.json({
        score: safeScore,
        maxMarks,
        verdict: String(parsed.verdict || (safeScore >= 4 ? 'Strong Answer' : safeScore >= 2.5 ? 'Partially Correct' : 'Needs Review')),
        feedback: String(parsed.feedback || ''),
        spokenFeedback: String(parsed.spokenFeedback || parsed.feedback || ''),
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 4).map(String) : [],
        missingKeywords: Array.isArray(parsed.missingKeywords) ? parsed.missingKeywords.slice(0, 6).map(String) : [],
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes.slice(0, 4).map(String) : [],
        idealAnswer: String(parsed.idealAnswer || ''),
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 4. Context-Aware 24/7 AI Doubt Solver Tutor (English + Hinglish)
  app.post('/api/ai/tutor', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const message = sanitizeText(req.body?.message, 2500);
    const context = req.body?.context ?? {};
    const classLevel = sanitizeText(context.classLevel, 40) || 'Class 10';
    const subject = sanitizeText(context.subject, 80) || 'General CBSE';
    const chapter = sanitizeText(context.chapter, 160) || '';
    const studentName = sanitizeText(req.body?.studentName, 60);
    const ageNum = Number(req.body?.studentAge);
    const studentAge = Number.isFinite(ageNum) && ageNum >= 10 && ageNum <= 25 ? Math.round(ageNum) : null;
    const languageMode = sanitizeText(req.body?.languageMode, 30) || 'auto';

    const history = Array.isArray(req.body?.history)
      ? req.body.history
          .slice(-8)
          .map((item: { role?: unknown; text?: unknown }) => ({
            role: item.role === 'model' ? 'model' : 'user',
            text: sanitizeText(item.text, 1500),
          }))
          .filter((item: { text: string }) => item.text.length > 0)
      : [];

    if (!message) {
      res.status(400).json({ error: 'Please type or speak your doubt first.' });
      return;
    }

    const chapterLine = chapter
      ? `The student is currently studying: ${classLevel} -> ${subject} -> Chapter: "${chapter}".`
      : `The student is currently browsing: ${classLevel} (${subject}).`;

    const studentPersonaLine = studentName
      ? `You are mentoring ${studentName}${studentAge ? `, age ${studentAge}` : ''} (${classLevel}). Tailor your analogies, pacing, and encouragement to fit a ${studentAge ? `${studentAge}-year-old` : classLevel} learner, and use their name naturally when helpful.`
      : '';

    const languageInstruction =
      languageMode === 'hinglish'
        ? 'Reply in friendly, clear Hinglish (Hindi written in Roman script mixed with English scientific/math terms) so it feels like a top Indian board tutor.'
        : languageMode === 'english'
          ? 'Reply in clear, simple, exam-ready English.'
          : 'Detect whether the student wrote in English or Hinglish. Reply in the same style (friendly Hinglish if they ask in Hinglish, crisp English otherwise).';

    const transcript = history.length
      ? history
          .map((h: { role: string; text: string }) =>
            h.role === 'model' ? `Tutor: ${h.text}` : `Student: ${h.text}`,
          )
          .join('\n') + '\n'
      : '';

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        store: false,
        system_instruction:
          'You are Toppers Desk AI Tutor, a friendly, patient, 24/7 CBSE Board exam mentor aligned with NCERT textbooks. ' +
          `${chapterLine} ${studentPersonaLine} ` +
          `${languageInstruction} ` +
          'Format answers clearly with short steps, bullet points, or plain readable formulas (like F = ma, a^2 + b^2 = c^2, √2). ' +
          'Avoid overly long essays; keep answers crisp and memorable. ' +
          'ALWAYS end every single reply on a new line with a concise, practical board-exam tip starting with "Pro Exam Tip: ".',
        input: `${transcript}Student: ${message}\nTutor:`,
        generation_config: { thinking_level: 'minimal' },
      });

      const reply = extractOutputText(interaction);
      if (!reply) {
        res.status(502).json({ error: 'AI Tutor returned an empty reply. Please try rephrasing your question.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 5. Auto-Load Complete Chapter Study Material (NCERT Q&A + Summaries + Board PYQs)
  app.post('/api/ai/chapter-content', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const classLevel = sanitizeText(req.body?.classLevel, 40) || 'Class 10';
    const subject = sanitizeText(req.body?.subject, 80) || 'Science';
    const chapter = sanitizeText(req.body?.chapter, 160);
    const topics = Array.isArray(req.body?.topics)
      ? req.body.topics.slice(0, 8).map((t: unknown) => sanitizeText(t, 100)).filter(Boolean)
      : [];

    if (!chapter) {
      res.status(400).json({ error: 'Chapter title is required.' });
      return;
    }

    const schema = {
      type: 'object',
      properties: {
        solutions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              exercise: { type: 'string' },
              questionNumber: { type: 'string' },
              question: { type: 'string' },
              difficulty: { type: 'string' },
              steps: { type: 'array', items: { type: 'string' } },
              finalAnswer: { type: 'string' },
            },
            required: ['exercise', 'questionNumber', 'question', 'difficulty', 'steps', 'finalAnswer'],
          },
        },
        pyqs: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              year: { type: 'integer' },
              category: { type: 'string' },
              marks: { type: 'integer' },
              setLabel: { type: 'string' },
              question: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              markingScheme: { type: 'array', items: { type: 'string' } },
              boardAnswer: { type: 'string' },
            },
            required: ['year', 'category', 'marks', 'setLabel', 'question', 'options', 'markingScheme', 'boardAnswer'],
          },
        },
        briefSummary: {
          type: 'object',
          properties: {
            bullets: { type: 'array', items: { type: 'string' } },
            formulasOrDates: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  expression: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['label', 'expression', 'note'],
              },
            },
            examTips: { type: 'array', items: { type: 'string' } },
          },
          required: ['bullets', 'formulasOrDates', 'examTips'],
        },
        longSummary: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string' },
              explanation: { type: 'string' },
              keyPoints: { type: 'array', items: { type: 'string' } },
            },
            required: ['heading', 'explanation', 'keyPoints'],
          },
        },
      },
      required: ['solutions', 'pyqs', 'briefSummary', 'longSummary'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        store: false,
        system_instruction:
          'You are an expert CBSE curriculum author creating verified, NCERT-aligned study material. ' +
          'Generate accurate, factual, exam-ready content with clean readable math/science notation (e.g., F = ma, a^2 + b^2 = c^2, √2, H₂SO₄). ' +
          'For solutions[].difficulty use ONLY "Easy", "Medium", or "Board Favorite". ' +
          'For pyqs[].category use ONLY "1-Mark MCQ", "2-Mark", "3-Mark", "5-Mark", or "Case-Study Based". ' +
          'Provide exactly 4 distinct strings in pyqs[].options for "1-Mark MCQ", and an empty array [] for all non-MCQ categories. ' +
          'Keep every answer crisp, syllabus-accurate, and directly aligned with CBSE marking schemes.',
        input:
          `Generate a complete study pack for CBSE ${classLevel} ${subject}, chapter "${chapter}".` +
          (topics.length ? ` Core topics: ${topics.join(', ')}.` : '') +
          ' Include: (1) 5 varied NCERT Exercise Q&A with step-by-step derivations and final answers; ' +
          '(2) 5 Board PYQs spanning one each of 1-Mark MCQ, 2-Mark, 3-Mark, 5-Mark, and Case-Study Based (years between 2018 and 2026); ' +
          '(3) briefSummary with 5 high-yield bullets, 4 key formulas/dates/facts, and 3 exam tips; ' +
          '(4) longSummary with 3 detailed conceptual sections.',
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const parsed = parseJsonSafe<{
        solutions: Array<{
          exercise: string;
          questionNumber: string;
          question: string;
          difficulty: string;
          steps: string[];
          finalAnswer: string;
        }>;
        pyqs: Array<{
          year: number;
          category: string;
          marks: number;
          setLabel: string;
          question: string;
          options: string[];
          markingScheme: string[];
          boardAnswer: string;
        }>;
        briefSummary: {
          bullets: string[];
          formulasOrDates: Array<{ label: string; expression: string; note: string }>;
          examTips: string[];
        };
        longSummary: Array<{
          heading: string;
          explanation: string;
          keyPoints: string[];
        }>;
      }>(extractOutputText(interaction));

      if (!parsed || !Array.isArray(parsed.solutions) || !Array.isArray(parsed.pyqs)) {
        res.status(502).json({ error: 'Received an unexpected study pack format. Please retry.' });
        return;
      }

      const validDifficulties = new Set(['Easy', 'Medium', 'Board Favorite']);
      const validCategories = new Set(['1-Mark MCQ', '2-Mark', '3-Mark', '5-Mark', 'Case-Study Based']);
      const stamp = Date.now();

      const solutions = parsed.solutions.slice(0, 6).map((s, idx) => ({
        id: `ai-sol-${stamp}-${idx}`,
        exercise: sanitizeText(s.exercise, 60) || `NCERT Ex ${idx + 1}`,
        questionNumber: sanitizeText(s.questionNumber, 20) || `Q${idx + 1}`,
        question: sanitizeText(s.question, 1000),
        difficulty: validDifficulties.has(s.difficulty) ? s.difficulty : 'Medium',
        steps: Array.isArray(s.steps) ? s.steps.slice(0, 8).map((st) => sanitizeText(st, 600)).filter(Boolean) : [],
        finalAnswer: sanitizeText(s.finalAnswer, 500),
      })).filter((s) => s.question);

      const pyqs = parsed.pyqs.slice(0, 6).map((q, idx) => {
        const category = validCategories.has(q.category) ? q.category : '3-Mark';
        const isMcq = category === '1-Mark MCQ';
        const opts = isMcq && Array.isArray(q.options) ? q.options.slice(0, 4).map((o) => sanitizeText(o, 220)).filter(Boolean) : [];
        return {
          id: `ai-pyq-${stamp}-${idx}`,
          year: Number.isFinite(q.year) && q.year >= 2016 && q.year <= 2026 ? Math.round(q.year) : 2024,
          category,
          marks: Number.isFinite(q.marks) && q.marks >= 1 && q.marks <= 5 ? Math.round(q.marks) : (isMcq ? 1 : 3),
          setLabel: sanitizeText(q.setLabel, 50) || 'Board Pattern',
          question: sanitizeText(q.question, 1200),
          ...(opts.length === 4 ? { options: opts } : {}),
          markingScheme: Array.isArray(q.markingScheme) ? q.markingScheme.slice(0, 6).map((m) => sanitizeText(m, 300)).filter(Boolean) : [],
          boardAnswer: sanitizeText(q.boardAnswer, 1800),
          videoQuery: `${classLevel} ${subject} ${chapter} ${category} PYQ`,
        };
      }).filter((q) => q.question);

      const briefSummary = {
        bullets: Array.isArray(parsed.briefSummary?.bullets)
          ? parsed.briefSummary.bullets.slice(0, 8).map((b) => sanitizeText(b, 350)).filter(Boolean)
          : [],
        formulasOrDates: Array.isArray(parsed.briefSummary?.formulasOrDates)
          ? parsed.briefSummary.formulasOrDates.slice(0, 8).map((f) => ({
              label: sanitizeText(f.label, 80),
              expression: sanitizeText(f.expression, 180),
              note: sanitizeText(f.note, 140),
            })).filter((f) => f.label && f.expression)
          : [],
        examTips: Array.isArray(parsed.briefSummary?.examTips)
          ? parsed.briefSummary.examTips.slice(0, 5).map((t) => sanitizeText(t, 280)).filter(Boolean)
          : [],
      };

      const longSummary = Array.isArray(parsed.longSummary)
        ? parsed.longSummary.slice(0, 5).map((sec) => ({
            heading: sanitizeText(sec.heading, 120),
            explanation: sanitizeText(sec.explanation, 1400),
            keyPoints: Array.isArray(sec.keyPoints)
              ? sec.keyPoints.slice(0, 6).map((kp) => sanitizeText(kp, 300)).filter(Boolean)
              : [],
          })).filter((sec) => sec.heading && sec.explanation)
        : [];

      res.json({
        solutions,
        pyqs,
        briefSummary,
        longSummary,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 6. Generate Unlimited Additional Q&A or Board PYQs
  app.post('/api/ai/more-questions', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const classLevel = sanitizeText(req.body?.classLevel, 40) || 'Class 10';
    const subject = sanitizeText(req.body?.subject, 80) || 'Science';
    const chapter = sanitizeText(req.body?.chapter, 160);
    const kind = req.body?.kind === 'pyq' ? 'pyq' : req.body?.kind === 'ncert' ? 'ncert' : '';
    const topics = Array.isArray(req.body?.topics)
      ? req.body.topics.slice(0, 8).map((t: unknown) => sanitizeText(t, 100)).filter(Boolean)
      : [];
    const existingQuestions = Array.isArray(req.body?.existingQuestions)
      ? req.body.existingQuestions.slice(-12).map((q: unknown) => sanitizeText(q, 240)).filter(Boolean)
      : [];
    const countRaw = Number(req.body?.count);
    const count = Number.isFinite(countRaw) ? Math.min(Math.max(Math.round(countRaw), 2), 6) : (kind === 'pyq' ? 4 : 3);

    if (!chapter || !kind) {
      res.status(400).json({ error: 'Chapter title and valid kind ("ncert" or "pyq") are required.' });
      return;
    }

    const avoidLine = existingQuestions.length
      ? ` Do NOT repeat or closely paraphrase any of these already-shown questions: ${existingQuestions.join(' | ')}`
      : '';

    try {
      if (kind === 'ncert') {
        const schema = {
          type: 'object',
          properties: {
            solutions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  exercise: { type: 'string' },
                  questionNumber: { type: 'string' },
                  question: { type: 'string' },
                  difficulty: { type: 'string' },
                  steps: { type: 'array', items: { type: 'string' } },
                  finalAnswer: { type: 'string' },
                },
                required: ['exercise', 'questionNumber', 'question', 'difficulty', 'steps', 'finalAnswer'],
              },
            },
          },
          required: ['solutions'],
        };

        const interaction = await ai.interactions.create({
          model: MODEL,
          store: false,
          system_instruction:
            'You are a senior CBSE teacher writing fresh step-by-step NCERT exercise & exemplar practice solutions. ' +
            'Use clean readable formulas. For difficulty use ONLY "Easy", "Medium", or "Board Favorite".',
          input:
            `Generate ${count} brand-new NCERT-style practice questions with complete step-by-step solutions for ${classLevel} ${subject}, chapter "${chapter}".` +
            (topics.length ? ` Focus topics: ${topics.join(', ')}.` : '') +
            avoidLine,
          generation_config: { thinking_level: 'minimal' },
          response_format: { type: 'text', mime_type: 'application/json', schema },
        });

        const parsed = parseJsonSafe<{
          solutions: Array<{
            exercise: string;
            questionNumber: string;
            question: string;
            difficulty: string;
            steps: string[];
            finalAnswer: string;
          }>;
        }>(extractOutputText(interaction));

        if (!parsed || !Array.isArray(parsed.solutions) || parsed.solutions.length === 0) {
          res.status(502).json({ error: 'Could not generate more Q&A right now. Please try again.' });
          return;
        }

        const validDifficulties = new Set(['Easy', 'Medium', 'Board Favorite']);
        const stamp = Date.now();
        const solutions = parsed.solutions.slice(0, count).map((s, idx) => ({
          id: `ai-extra-sol-${stamp}-${idx}`,
          exercise: sanitizeText(s.exercise, 60) || 'Extra Practice',
          questionNumber: sanitizeText(s.questionNumber, 20) || `Q${idx + 1}`,
          question: sanitizeText(s.question, 1000),
          difficulty: validDifficulties.has(s.difficulty) ? s.difficulty : 'Medium',
          steps: Array.isArray(s.steps) ? s.steps.slice(0, 8).map((st) => sanitizeText(st, 600)).filter(Boolean) : [],
          finalAnswer: sanitizeText(s.finalAnswer, 500),
        })).filter((s) => s.question);

        res.json({ kind: 'ncert', solutions });
        return;
      }

      // kind === 'pyq'
      const schema = {
        type: 'object',
        properties: {
          pyqs: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                year: { type: 'integer' },
                category: { type: 'string' },
                marks: { type: 'integer' },
                setLabel: { type: 'string' },
                question: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                markingScheme: { type: 'array', items: { type: 'string' } },
                boardAnswer: { type: 'string' },
              },
              required: ['year', 'category', 'marks', 'setLabel', 'question', 'options', 'markingScheme', 'boardAnswer'],
            },
          },
        },
        required: ['pyqs'],
      };

      const interaction = await ai.interactions.create({
        model: MODEL,
        store: false,
        system_instruction:
          'You are a CBSE Board paper setter crafting realistic exam PYQ practice questions with marking schemes. ' +
          'For category use ONLY "1-Mark MCQ", "2-Mark", "3-Mark", "5-Mark", or "Case-Study Based". ' +
          'Include 4 distinct options for "1-Mark MCQ" and empty array [] for non-MCQ.',
        input:
          `Generate ${count} brand-new CBSE Board exam questions (mixing 1-Mark MCQ, 2-Mark, 3-Mark, 5-Mark, or Case-Study Based) for ${classLevel} ${subject}, chapter "${chapter}".` +
          (topics.length ? ` Focus topics: ${topics.join(', ')}.` : '') +
          avoidLine,
        generation_config: { thinking_level: 'minimal' },
        response_format: { type: 'text', mime_type: 'application/json', schema },
      });

      const parsed = parseJsonSafe<{
        pyqs: Array<{
          year: number;
          category: string;
          marks: number;
          setLabel: string;
          question: string;
          options: string[];
          markingScheme: string[];
          boardAnswer: string;
        }>;
      }>(extractOutputText(interaction));

      if (!parsed || !Array.isArray(parsed.pyqs) || parsed.pyqs.length === 0) {
        res.status(502).json({ error: 'Could not generate more PYQs right now. Please try again.' });
        return;
      }

      const validCategories = new Set(['1-Mark MCQ', '2-Mark', '3-Mark', '5-Mark', 'Case-Study Based']);
      const stamp = Date.now();
      const pyqs = parsed.pyqs.slice(0, count).map((q, idx) => {
        const category = validCategories.has(q.category) ? q.category : '3-Mark';
        const isMcq = category === '1-Mark MCQ';
        const opts = isMcq && Array.isArray(q.options) ? q.options.slice(0, 4).map((o) => sanitizeText(o, 220)).filter(Boolean) : [];
        return {
          id: `ai-extra-pyq-${stamp}-${idx}`,
          year: Number.isFinite(q.year) && q.year >= 2016 && q.year <= 2026 ? Math.round(q.year) : 2025,
          category,
          marks: Number.isFinite(q.marks) && q.marks >= 1 && q.marks <= 5 ? Math.round(q.marks) : (isMcq ? 1 : 3),
          setLabel: sanitizeText(q.setLabel, 50) || 'Extra Practice Set',
          question: sanitizeText(q.question, 1200),
          ...(opts.length === 4 ? { options: opts } : {}),
          markingScheme: Array.isArray(q.markingScheme) ? q.markingScheme.slice(0, 6).map((m) => sanitizeText(m, 300)).filter(Boolean) : [],
          boardAnswer: sanitizeText(q.boardAnswer, 1800),
          videoQuery: `${classLevel} ${subject} ${chapter} ${category} board question`,
        };
      }).filter((q) => q.question);

      res.json({ kind: 'pyq', pyqs });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 7. Generate Topper-Style Revision Notes (Original, Copyright-Safe, NCERT-Aligned)
  app.post('/api/ai/topper-notes', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const classLevel = sanitizeText(req.body?.classLevel, 40) || 'Class 10';
    const subject = sanitizeText(req.body?.subject, 80) || 'Science';
    const chapter = sanitizeText(req.body?.chapter, 160);
    const topics = Array.isArray(req.body?.topics)
      ? req.body.topics.slice(0, 8).map((t: unknown) => sanitizeText(t, 100)).filter(Boolean)
      : [];

    if (!chapter) {
      res.status(400).json({ error: 'Chapter title is required.' });
      return;
    }

    const schema = {
      type: 'object',
      properties: {
        lineByLineHighlights: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              topic: { type: 'string' },
              highlight: { type: 'string' },
              ncertRef: { type: 'string' },
            },
            required: ['topic', 'highlight', 'ncertRef'],
          },
        },
        realLifeExamples: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              concept: { type: 'string' },
              indianExample: { type: 'string' },
              whyItWorks: { type: 'string' },
            },
            required: ['concept', 'indianExample', 'whyItWorks'],
          },
        },
        mnemonics: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              trick: { type: 'string' },
              remembers: { type: 'string' },
            },
            required: ['title', 'trick', 'remembers'],
          },
        },
        diagramsAndFormulas: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              detail: { type: 'string' },
              boardNote: { type: 'string' },
            },
            required: ['label', 'detail', 'boardNote'],
          },
        },
        examTrapAlerts: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              trap: { type: 'string' },
              fix: { type: 'string' },
            },
            required: ['trap', 'fix'],
          },
        },
        quickRecallChecklist: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: [
        'lineByLineHighlights',
        'realLifeExamples',
        'mnemonics',
        'diagramsAndFormulas',
        'examTrapAlerts',
        'quickRecallChecklist',
      ],
    };

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        store: false,
        system_instruction:
          'You are an All-India CBSE Board Topper and mentor authoring ultra-crisp, original, copyright-safe revision notes aligned strictly to the official NCERT syllabus. ' +
          'Write concise, scannable, high-yield study bullets with clean readable math/science notation (e.g., 1/f = 1/v + 1/u, sin²θ + cos²θ = 1, H₂SO₄). ' +
          'Never copy copyrighted coaching books verbatim; synthesize fresh explanations, catchy memory tricks/mnemonics, diagram/formula blueprints, and realistic exam trap alerts.',
        input:
          `Create CBSE Deep Knowledge & Topper Exam Notes for ${classLevel} ${subject}, chapter "${chapter}".` +
          (topics.length ? ` Core topics: ${topics.join(', ')}.` : '') +
          ' Include: ' +
          '(1) 5 ultra-crisp NCERT line-by-line hidden gems/highlights for 1-mark MCQs & Assertion-Reason with short section references; ' +
          '(2) 3 relatable Indian daily-life examples connecting core concepts to everyday life (e.g., chai/pressure cooker, Indian Railways, cricket, monsoons, UPI/markets, festivals); ' +
          '(3) 3 clever memory tricks / mnemonics to recall sequences, signs, dates, or formulas fast; ' +
          '(4) 4 must-draw diagrams, flowcharts, or key formula cards with board-exam presentation tips; ' +
          '(5) 3 "Board Examiner\'s Mistake Alerts" pairing a common student mistake (trap) with the exact scoring correction (fix); ' +
          '(6) 4 rapid exam-morning self-check checklist items.',
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const parsed = parseJsonSafe<{
        lineByLineHighlights: Array<{ topic: string; highlight: string; ncertRef: string }>;
        realLifeExamples?: Array<{ concept: string; indianExample: string; whyItWorks: string }>;
        mnemonics: Array<{ title: string; trick: string; remembers: string }>;
        diagramsAndFormulas: Array<{ label: string; detail: string; boardNote: string }>;
        examTrapAlerts: Array<{ trap: string; fix: string }>;
        quickRecallChecklist: string[];
      }>(extractOutputText(interaction));

      if (!parsed || !Array.isArray(parsed.lineByLineHighlights) || parsed.lineByLineHighlights.length === 0) {
        res.status(502).json({ error: 'Could not generate topper notes right now. Please try again.' });
        return;
      }

      res.json({
        lineByLineHighlights: parsed.lineByLineHighlights.slice(0, 8).map((item) => ({
          topic: sanitizeText(item.topic, 100),
          highlight: sanitizeText(item.highlight, 420),
          ncertRef: sanitizeText(item.ncertRef, 80),
        })).filter((i) => i.highlight),
        realLifeExamples: Array.isArray(parsed.realLifeExamples)
          ? parsed.realLifeExamples.slice(0, 4).map((ex) => ({
              concept: sanitizeText(ex.concept, 100),
              indianExample: sanitizeText(ex.indianExample, 320),
              whyItWorks: sanitizeText(ex.whyItWorks, 260),
            })).filter((ex) => ex.concept && ex.indianExample)
          : [],
        mnemonics: Array.isArray(parsed.mnemonics)
          ? parsed.mnemonics.slice(0, 5).map((m) => ({
              title: sanitizeText(m.title, 100),
              trick: sanitizeText(m.trick, 300),
              remembers: sanitizeText(m.remembers, 240),
            })).filter((m) => m.trick)
          : [],
        diagramsAndFormulas: Array.isArray(parsed.diagramsAndFormulas)
          ? parsed.diagramsAndFormulas.slice(0, 6).map((d) => ({
              label: sanitizeText(d.label, 100),
              detail: sanitizeText(d.detail, 360),
              boardNote: sanitizeText(d.boardNote, 260),
            })).filter((d) => d.label && d.detail)
          : [],
        examTrapAlerts: Array.isArray(parsed.examTrapAlerts)
          ? parsed.examTrapAlerts.slice(0, 6).map((t) => ({
              trap: sanitizeText(t.trap, 300),
              fix: sanitizeText(t.fix, 300),
            })).filter((t) => t.trap && t.fix)
          : [],
        quickRecallChecklist: Array.isArray(parsed.quickRecallChecklist)
          ? parsed.quickRecallChecklist.slice(0, 6).map((c) => sanitizeText(c, 220)).filter(Boolean)
          : [],
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // SEO: Dynamic robots.txt and sitemap.xml using APP_URL or validated request origin
  function escapeXml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function resolvePublicOrigin(req: Request): string {
    const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    if (envUrl) {
      try {
        const parsed = new URL(envUrl);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.origin;
        }
      } catch {
        // Fallback to request headers
      }
    }
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = rawProto === 'http' ? 'http' : 'https';
    const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || 'localhost')
      .split(',')[0]
      .trim();
    const safeHost = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost) ? rawHost : 'localhost';
    return `${proto}://${safeHost}`;
  }

  function injectSeoMeta(html: string, origin: string): string {
    const extraTags: string[] = [
      `<link rel="canonical" href="${escapeXml(origin)}/" />`,
      `<meta property="og:url" content="${escapeXml(origin)}/" />`,
    ];
    const verificationToken = (process.env.GOOGLE_SITE_VERIFICATION || '').trim();
    if (/^[A-Za-z0-9_-]{10,120}$/.test(verificationToken)) {
      extraTags.push(
        `<meta name="google-site-verification" content="${verificationToken}" />`,
      );
    }
    return html
      .replace(
        /<meta property="og:image" content="\/pwa-512x512\.png" \/>/,
        `<meta property="og:image" content="${escapeXml(origin)}/pwa-512x512.png" />`,
      )
      .replace(
        /<meta name="twitter:image" content="\/pwa-512x512\.png" \/>/,
        `<meta name="twitter:image" content="${escapeXml(origin)}/pwa-512x512.png" />`,
      )
      .replace(
        '"@type": "WebSite",',
        `"@type": "WebSite",\n            "url": "${escapeXml(origin)}/",`,
      )
      .replace(
        '"url": "/logo.png"',
        `"url": "${escapeXml(origin)}/logo.png"`,
      )
      .replace('</head>', `    ${extraTags.join('\n    ')}\n  </head>`);
  }

  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `  <url>\n` +
      `    <loc>${escapeXml(origin)}/</loc>\n` +
      `    <lastmod>${today}</lastmod>\n` +
      `    <changefreq>weekly</changefreq>\n` +
      `    <priority>1.0</priority>\n` +
      `  </url>\n` +
      `</urlset>\n`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  // Mount Vite in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Strip Vite's WebSocket connect call in middleware mode (HMR is disabled)
    // while keeping all real @vite/client exports (updateStyle, removeStyle, etc.).
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const mod = await vite.transformRequest('/@vite/client');
        if (!mod?.code) {
          next();
          return;
        }
        const code = mod.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in middleware mode */',
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;',
          );
        res.setHeader('Content-Type', 'application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(code);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    const indexHtmlPath = path.join(distPath, 'index.html');
    const rawIndexHtml = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, 'utf-8')
      : '';
    app.get('/', (req: Request, res: Response) => {
      if (rawIndexHtml) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(injectSeoMeta(rawIndexHtml, resolvePublicOrigin(req)));
        return;
      }
      res.sendFile(indexHtmlPath);
    });
    app.use(express.static(distPath, { index: false }));
    app.use((req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (rawIndexHtml) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(injectSeoMeta(rawIndexHtml, resolvePublicOrigin(req)));
        return;
      }
      res.sendFile(indexHtmlPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Toppers Desk server running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
