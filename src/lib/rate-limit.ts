// In-memory sliding-window rate limiter for /api/chat.
//
// Limitation: counters live in this server process. That fully protects a single
// long-running server (`next start`), but on serverless hosts each instance has its
// own counters — pair it with the host's rate limiting / firewall in production.

interface RateWindow {
  limit: number;
  windowMs: number;
}

/** Every request costs OpenAI + Kapruka calls, so limits are per client IP. */
const WINDOWS: RateWindow[] = [
  { limit: 10, windowMs: 60_000 }, // burst: 10 per minute
  { limit: 60, windowMs: 60 * 60_000 }, // sustained: 60 per hour
];
const LONGEST_WINDOW_MS = Math.max(...WINDOWS.map((w) => w.windowMs));

/** Sweep idle clients once the map grows this large, so memory stays bounded. */
const MAX_TRACKED_CLIENTS = 10_000;

const hits = new Map<string, number[]>(); // client key → request timestamps (ascending)

export type RateLimitResult =
  | { limited: false }
  | { limited: true; retryAfterSeconds: number };

/**
 * Identifies the client by IP. Behind a proxy/host (e.g. Vercel) the first
 * x-forwarded-for entry is the real client; without one, all requests share a bucket.
 */
export function getClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip')?.trim() || 'unknown';
}

/** Records the request if allowed; otherwise says how long to wait. */
export function checkRateLimit(key: string, now: number = Date.now()): RateLimitResult {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < LONGEST_WINDOW_MS);

  for (const { limit, windowMs } of WINDOWS) {
    const inWindow = recent.filter((t) => now - t < windowMs);
    if (inWindow.length >= limit) {
      // The window frees a slot when its oldest request ages out.
      const retryAfterMs = inWindow[0] + windowMs - now;
      hits.set(key, recent);
      return { limited: true, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
    }
  }

  recent.push(now);
  hits.set(key, recent);
  if (hits.size > MAX_TRACKED_CLIENTS) sweepIdleClients(now);
  return { limited: false };
}

function sweepIdleClients(now: number): void {
  for (const [key, timestamps] of hits) {
    const latest = timestamps[timestamps.length - 1];
    if (latest === undefined || now - latest >= LONGEST_WINDOW_MS) hits.delete(key);
  }
}
