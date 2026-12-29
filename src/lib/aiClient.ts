const DEFAULT_TIMEOUT_MS = 35_000;

export async function postAiJson<T>(
  endpoint: string,
  payload: unknown,
  fallbackError: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'The AI took too long to respond (request timed out). Please check your connection and try again.',
      );
    }
    throw new Error(
      'Network error while connecting to Toppers Desk AI. Please check your internet connection and retry.',
    );
  } finally {
    window.clearTimeout(timer);
  }

  const rawText = await res.text();
  let parsed: unknown = null;
  if (rawText) {
    const cleaned = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const serverMsg =
      parsed && typeof parsed === 'object' && 'error' in parsed && typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : '';
    if (serverMsg) {
      throw new Error(serverMsg);
    }
    if (res.status === 503) {
      throw new Error('AI service is temporarily unavailable. Please verify GEMINI_API_KEY in Settings > Secrets.');
    }
    if (res.status === 429) {
      throw new Error('AI rate limit reached. Please wait a few seconds and try again.');
    }
    throw new Error(`${fallbackError} (HTTP ${res.status})`);
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Received an unreadable response from the AI server. Please try again.');
  }

  return parsed as T;
}
