"use client";
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { notifyProfileUpdated, useAuth } from "@/lib/auth";
import { FREE_LESSONS, LESSONS, lessonIndex } from "./curriculum";

/**
 * Noob Mode progress lives in two places: this device (so a visitor never loses
 * a level, even offline) and the account (so it follows you). The device copy
 * remembers whose it is. Guest progress merges into whatever account signs in;
 * another account's progress is dropped when someone else signs in.
 */

const KEY = "fdcp:learn:v1";
const EVENT = "fdcp:learn-progress";

export interface Entry {
  stars: number;
  at: string;
}

interface Stored {
  /** User id the progress belongs to; null for a visitor with no session yet. */
  owner: string | null;
  /** True when the owner was a real account, not a guest. */
  account: boolean;
  done: Record<string, Entry>;
}

const EMPTY: Stored = { owner: null, account: false, done: {} };
let cache: { raw: string | null; value: Stored } | null = null;

function read(): Stored {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (cache && cache.raw === raw) return cache.value;
  let value = EMPTY;
  try {
    const parsed = raw ? (JSON.parse(raw) as Stored) : null;
    if (parsed && typeof parsed.done === "object") value = parsed;
  } catch {
    // corrupt: start again
  }
  cache = { raw, value };
  return value;
}

function write(next: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // private mode: progress lasts for this page only
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function starsFor(mistakes: number): number {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}

export interface CompleteResult {
  /** True if this was the first time the level was finished. */
  first: boolean;
  /** Streak after saving, when the server answered. */
  streak: number | null;
  /** The server refused: the guest has to make an account first. */
  needAccount: boolean;
}

function useLearnProgressState() {
  const { ready, user, isAnonymous } = useAuth();
  const stored = useSyncExternalStore(subscribe, read, () => EMPTY);
  const [synced, setSynced] = useState(false);

  // Bring the device copy and the account together once we know who's here.
  const uid = user?.id ?? null;
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    (async () => {
      let local = read();
      // Someone else's account progress on this device: drop it.
      if (local.account && local.owner && local.owner !== uid) local = { ...EMPTY };
      if (!uid) {
        if (alive) setSynced(true);
        return;
      }
      try {
        const rows = await api.myLearnProgress();
        const done: Record<string, Entry> = { ...local.done };
        const server = new Set<string>();
        for (const r of rows) {
          server.add(r.lesson);
          const mine = done[r.lesson];
          done[r.lesson] = { stars: Math.max(r.stars, mine?.stars ?? 0), at: mine?.at ?? r.firstDoneAt };
        }
        const missing = Object.entries(local.done).filter(([id]) => !server.has(id));
        if (missing.length && !isAnonymous) {
          await api.importLearnProgress(missing.map(([lesson, e]) => ({ lesson, stars: e.stars })));
        }
        if (alive) write({ owner: uid, account: !isAnonymous, done });
      } catch {
        // offline or server not ready: keep the device copy
        if (alive) write({ ...local, owner: local.owner ?? uid, account: local.account || !isAnonymous });
      } finally {
        if (alive) setSynced(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [ready, uid, isAnonymous]);

  const done = useMemo(() => new Set(Object.keys(stored.done)), [stored]);

  /** Guests may play the free levels; the rest need an account. */
  const needsAccount = useCallback(
    (lessonId: string) => lessonIndex(lessonId) >= FREE_LESSONS && (!user || isAnonymous),
    [user, isAnonymous],
  );

  const complete = useCallback(
    async (lessonId: string, stars: number): Promise<CompleteResult> => {
      const cur = read();
      const first = !cur.done[lessonId];
      const prev = cur.done[lessonId];
      write({
        ...cur,
        done: { ...cur.done, [lessonId]: { stars: Math.max(stars, prev?.stars ?? 0), at: prev?.at ?? new Date().toISOString() } },
      });
      try {
        const r = await api.completeLesson(lessonId, stars);
        notifyProfileUpdated();
        return { first, streak: r.streak, needAccount: false };
      } catch (e) {
        const code = (e as { code?: string }).code;
        return { first, streak: null, needAccount: code === "42501" };
      }
    },
    [],
  );

  const count = done.size;
  return useMemo(
    () => ({
      ready: ready && synced,
      done,
      entries: stored.done,
      count,
      total: LESSONS.length,
      needsAccount,
      complete,
    }),
    [ready, synced, done, stored.done, count, needsAccount, complete],
  );
}

export type LearnProgress = ReturnType<typeof useLearnProgressState>;

const Ctx = createContext<LearnProgress | null>(null);

/** One copy of the progress (and one server sync) for every Noob Mode page. */
export function LearnProgressProvider({ children }: { children: React.ReactNode }) {
  const value = useLearnProgressState();
  return createElement(Ctx.Provider, { value }, children);
}

export function useLearnProgress(): LearnProgress {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLearnProgress must be used inside <LearnProgressProvider>");
  return v;
}
