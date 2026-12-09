// ============================================================================
// PASTE YOUR GOOGLE APPS SCRIPT WEB APP URL BELOW:
// Example: 'https://script.google.com/macros/s/AKfycbx.../exec'
// ============================================================================
export const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxQMCDDh7WmCXR3joTHX3G8inxIJGDEkLSQcwrO0NkJewyY6X-1fE4s-tsJPOZyUTWD/exec';

export const APPS_SCRIPT_STORAGE_KEY = 'docconnect_apps_script_url';

export function getSavedAppsScriptUrl(): string {
  try {
    const saved = localStorage.getItem(APPS_SCRIPT_STORAGE_KEY);
    if (saved && saved.startsWith('http')) return saved;
  } catch {
    // Ignore storage access errors
  }
  return SCRIPT_URL.startsWith('http') ? SCRIPT_URL : '';
}

export interface SheetFetchResult {
  ok: boolean;
  doctors?: Array<Record<string, unknown>>;
  slots?: Array<Record<string, unknown>>;
  appointments?: Array<Record<string, unknown>>;
  error?: string;
}

export async function fetchFromAppsScript(url: string): Promise<SheetFetchResult> {
  if (!url || !url.startsWith('http')) {
    return { ok: false, error: 'No Google Apps Script Web App URL configured.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    const json = (await res.json()) as SheetFetchResult;
    if (!json || !json.ok) {
      return { ok: false, error: json?.error || 'Google Sheet returned an error.' };
    }
    return json;
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach Google Apps Script URL.',
    };
  }
}

export async function postToAppsScript(
  url: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  if (!url || !url.startsWith('http')) {
    return { ok: false, error: 'No Google Apps Script URL configured.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    // Using text/plain avoids CORS preflight OPTIONS requests in Google Apps Script
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return { ok: Boolean(data?.ok), error: data?.error };
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to post to Google Sheet.',
    };
  }
}

const MONTH_MAP: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

export function parseSheetDate(raw: unknown, fallbackYmd: string): string {
  const str = String(raw || '').trim();
  if (!str) return fallbackYmd;
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) return str.slice(0, 10);

  // Handles Google Sheets JS Date string: "Thu Dec 10 2026 00:00:00 GMT+0530..."
  const match = str.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+(\d{4})/i);
  if (match) {
    const mm = MONTH_MAP[match[1].toLowerCase()] || '01';
    const dd = match[2].padStart(2, '0');
    return `${match[3]}-${mm}-${dd}`;
  }

  const d = new Date(str);
  if (!Number.isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return fallbackYmd;
}

export function parseSheetTime(raw: unknown, fallbackHm = '09:00'): string {
  const str = String(raw || '').trim();
  if (!str) return fallbackHm;

  // Handles "Sat Dec 30 1899 09:00:00 GMT+0521..." or "09:00 AM" or "14:30"
  const match = str.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);
  if (match) {
    let hour = Number(match[1]);
    const min = match[2];
    const ampm = match[3]?.toUpperCase();
    if (ampm === 'PM' && hour < 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${min}`;
  }
  return fallbackHm;
}

