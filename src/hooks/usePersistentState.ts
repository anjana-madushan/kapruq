'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { loadState, saveState } from '@/lib/storage';

interface PersistOptions<T> {
  /** Validates and rebuilds stored data; return undefined to discard it. */
  revive: (stored: unknown) => T | undefined;
  /** Shapes what gets written (e.g. trimming old messages). Defaults to the state itself. */
  serialize?: (state: T) => unknown;
}

/**
 * useState that survives page reloads via localStorage.
 *
 * Starts with `initial` on both server and first client render (so hydration
 * matches), then loads the saved value after mount. Saving only begins once
 * loading has finished, so the initial value never overwrites saved data.
 */
export function usePersistentState<T>(
  key: string,
  initial: T,
  { revive, serialize }: PersistOptions<T>
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(initial);
  const [hasLoaded, setHasLoaded] = useState(false);

  // Load once, in the browser, after hydration. Setting state here is intended:
  // we are syncing from an external store (localStorage) that the server can't read,
  // so reading it during render would cause a hydration mismatch.
  useEffect(() => {
    const saved = revive(loadState(key));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved !== undefined) setState(saved);
    setHasLoaded(true);
    // revive is a stable module-level function per caller; key never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Save on every change — but never before the saved value has been loaded.
  useEffect(() => {
    if (!hasLoaded) return;
    saveState(key, serialize ? serialize(state) : state);
  }, [key, state, hasLoaded, serialize]);

  return [state, setState];
}
