// Thin, failure-proof wrapper around localStorage.
// Storage can be unavailable (private mode, quota exceeded, blocked cookies), so
// every access is guarded: on failure the app simply behaves as if nothing was saved.

/** Bump the version when a stored shape changes, so old data is ignored, not misread. */
const PREFIX = 'kapruq:v1:';

export function loadState(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function saveState(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage blocked — keep working in memory only.
  }
}
