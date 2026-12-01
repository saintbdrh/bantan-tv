/**
 * Pure rules for the admin page and page-view counting (no Next.js or D1
 * imports, so tests/admin.test.mjs can load this file directly).
 */

/** ADMIN_EMAILS="a@x.mn, b@y.mn" -> ["a@x.mn", "b@y.mn"] (lower-case). */
export function parseAdminEmails(value: string | undefined): string[] {
  return (value ?? '')
    .split(/[,\s;]+/)
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.includes('@'));
}

export function isAdminEmail(email: string | undefined, list: string | undefined): boolean {
  if (!email) return false;
  return parseAdminEmails(list).includes(email.trim().toLowerCase());
}

/** Calendar day in Ulaanbaatar (UTC+8, no daylight saving) as YYYY-MM-DD. */
export function ulaanbaatarDay(date: Date = new Date()): string {
  return new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const MAX_PATH_LENGTH = 160;
// Pages that are not counted: the admin itself, API calls and Next internals.
const SKIP_PREFIXES = ['/admin', '/api', '/_next'];

/**
 * The path a page view is recorded under, or null when it should not be
 * counted. Query strings and fragments are dropped, trailing slashes removed,
 * and the length capped so the table cannot be filled with junk keys.
 */
export function normalizeTrackPath(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let path = raw.split(/[?#]/)[0].trim();
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  try {
    path = decodeURIComponent(path);
  } catch {
    return null;
  }
  if (/[\u0000-\u001f]/.test(path)) return null;
  if (path.length > 1) path = path.replace(/\/+$/, '');
  if (!path || path.length > MAX_PATH_LENGTH) return null;
  if (SKIP_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return null;
  return path;
}

const BOT_PATTERN = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor/i;

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  return !userAgent || BOT_PATTERN.test(userAgent);
}

export const MAX_HERO_SLIDES = 12;

/** Movie ids for the home hero: strings only, no duplicates, at most MAX_HERO_SLIDES. */
export function cleanHeroIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const id = item.trim();
    if (!id || id.length > 200 || ids.includes(id)) continue;
    ids.push(id);
    if (ids.length === MAX_HERO_SLIDES) break;
  }
  return ids;
}
