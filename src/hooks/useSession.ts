'use client';

import type { Session } from '@/types/session';
import { usePersistentState } from './usePersistentState';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createSession(): Session {
  return {
    id: crypto.randomUUID(),
    createdAt: new Date(),
    context: {},
  };
}

/** Reuses a valid stored session, otherwise starts a new one (never returns undefined). */
function reviveSession(stored: unknown): Session {
  const s = stored as Partial<Session> | undefined;
  if (typeof s?.id !== 'string' || !UUID_RE.test(s.id)) return createSession();

  const createdAt = new Date(s.createdAt ?? Date.now());
  return {
    id: s.id,
    createdAt: Number.isNaN(createdAt.getTime()) ? new Date() : createdAt,
    context: typeof s.context === 'object' && s.context !== null ? s.context : {},
  };
}

export function useSession() {
  // null until mounted (matches the server render), then the stored or a fresh session.
  const [session, setSession] = usePersistentState<Session | null>('session', null, {
    revive: reviveSession,
  });

  const updateContext = (patch: Record<string, unknown>) => {
    setSession((prev) => prev ? { ...prev, context: { ...prev.context, ...patch } } : prev);
  };

  return { session, updateContext };
}
