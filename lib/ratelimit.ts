// Best-effort in-memory sliding-window limiter, plus a client-IP helper.
//
// CAVEAT: on Cloudflare Workers, module globals live per-isolate and are neither shared
// nor durable, so this throttles within a single isolate only. Treat it as a fast first
// layer and a source of detection events; authoritative enforcement belongs in Cloudflare
// Rate Limiting rules or a Durable Object / KV counter.
// shortcut: per-isolate counter; upgrade to a Durable Object or KV for cross-isolate limits.
const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

function recent(key: string): number[] {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.set(key, arr);
  return arr;
}

export function isLocked(key: string, limit: number): boolean {
  return recent(key).length >= limit;
}

export function recordFailure(key: string): void {
  recent(key).push(Date.now());
}

export function clearKey(key: string): void {
  hits.delete(key);
}

// The caller's IP as Cloudflare sees it, for keying limits and events.
export function clientIp(req: Request): string {
  return (
    req.headers.get('cf-connecting-ip') ||
    (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    'unknown'
  );
}
