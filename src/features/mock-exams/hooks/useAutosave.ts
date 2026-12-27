import { useCallback, useEffect, useRef } from 'react';

/** Salva o estado mais recente com debounce e garante flush ao desmontar. */
export function useAutosave<T>(save: (value: T) => Promise<void>, delayMs = 350) {
  const saveRef = useRef(save);
  const pendingRef = useRef<T | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  saveRef.current = save;

  const flush = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const value = pendingRef.current;
    pendingRef.current = null;
    if (value !== null) {
      await saveRef.current(value);
    }
  }, []);

  const schedule = useCallback(
    (value: T) => {
      pendingRef.current = value;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        void flush();
      }, delayMs);
    },
    [delayMs, flush],
  );

  useEffect(() => () => {
    void flush();
  }, [flush]);

  return { schedule, flush };
}
