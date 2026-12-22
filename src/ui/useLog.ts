import { useCallback, useRef } from 'react';

/** Journal des actions de la partie, joint au rapport. */
export function useLog() {
  const ref = useRef<unknown[]>([]);
  const add = useCallback((entry: unknown) => {
    ref.current.push(entry);
  }, []);
  return { log: ref.current, add };
}
