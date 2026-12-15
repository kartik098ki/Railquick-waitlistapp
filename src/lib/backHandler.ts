import { useEffect, useRef } from 'react';

type BackHandler = () => boolean;

const handlers: Array<{ id: number; priority: number; fn: BackHandler }> = [];
let seq = 1;

/**
 * Registers an ordered back-button / gesture handler.
 * Higher priority (or more recently pushed equal-priority) handlers execute first.
 * Return `true` to consume the back event, or `false` to bubble to the previous handler.
 */
export function useBackHandler(enabled: boolean, onBack: BackHandler, priority = 10) {
  const fnRef = useRef(onBack);
  fnRef.current = onBack;

  useEffect(() => {
    if (!enabled) return;
    const entry = {
      id: seq++,
      priority,
      fn: () => fnRef.current(),
    };
    handlers.push(entry);
    return () => {
      const idx = handlers.findIndex((h) => h.id === entry.id);
      if (idx !== -1) handlers.splice(idx, 1);
    };
  }, [enabled, priority]);
}

export function dispatchAppBack(): boolean {
  const ordered = [...handlers].sort((a, b) =>
    b.priority !== a.priority ? b.priority - a.priority : b.id - a.id
  );
  for (const h of ordered) {
    if (h.fn()) return true;
  }
  return false;
}
