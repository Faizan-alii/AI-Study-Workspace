'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/lib/api/client';

export type AsyncState<T> =
  | { status: 'idle' | 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

/**
 * Every async operation in the app follows the same idle -> loading ->
 * success / error lifecycle (see UX spec). This hook centralizes that so
 * pages don't hand-roll loading/error booleans individually.
 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });

  const run = useCallback(() => {
    setState({ status: 'loading' });
    fn()
      .then((data) => setState({ status: 'success', data }))
      .catch((err) => {
        const message = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
        setState({ status: 'error', message });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { state, refetch: run };
}
