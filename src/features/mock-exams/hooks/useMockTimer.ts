import { useEffect, useRef, useState } from 'react';
import type { MockSession } from '@/shared/types/domain';

function remainingSeconds(session: MockSession | null): number {
  if (!session) return 0;
  const elapsed = Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000));
  return Math.max(0, session.timerLimitSec - elapsed);
}

/** Timer baseado em startedAt (offline-safe, não depende de relógio cumulativo). */
export function useMockTimer(session: MockSession | null, onExpire: () => void): number {
  const [remaining, setRemaining] = useState(() => remainingSeconds(session));
  const onExpireRef = useRef(onExpire);
  const expiredRef = useRef(false);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (!session || session.status !== 'IN_PROGRESS') return;
    expiredRef.current = false;

    const tick = () => {
      const value = remainingSeconds(session);
      setRemaining(value);
      if (value === 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpireRef.current();
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [session]);

  return remaining;
}
