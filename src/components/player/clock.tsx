"use client";
import { useCallback, useSyncExternalStore } from "react";
import { formatClock } from "@/lib/date";

/**
 * Current time, re-rendering every `interval` ms while active. Renders 0 on the
 * server and during hydration so prerendered HTML stays stable.
 */
export function useNow(active: boolean, interval = 250) {
  const subscribe = useCallback(
    (cb: () => void) => {
      if (!active) return () => {};
      const t = setInterval(cb, interval);
      return () => clearInterval(t);
    },
    [active, interval],
  );
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / interval) * interval,
    () => 0,
  );
}

export function Clock({
  baseMs,
  since,
  offset,
  extraMs = 0,
  className = "",
}: {
  baseMs: number;
  since: string | null;
  offset: number;
  extraMs?: number;
  className?: string;
}) {
  const now = useNow(since != null);
  const running = since && now ? Math.max(0, now + offset - Date.parse(since)) : 0;
  return <span className={`tabular font-mono ${className}`}>{formatClock(baseMs + running + extraMs)}</span>;
}
