"use client";
import { api } from "@/lib/api";
import { todayUTC } from "@/lib/date";
import { PENALTY } from "@/lib/site";
import type { DailySet, HintResult, MoveResult, PuzzleState } from "@/lib/types";

/**
 * The player talks to an engine. Today's set uses the server, which holds the
 * solutions and the clock. Past sets are practice: the solution is public, so
 * we check moves locally and keep progress in localStorage.
 */
export interface PuzzleEngine {
  mode: "live" | "practice";
  restore(): Promise<PuzzleState[]>;
  open(idx: number): Promise<PuzzleState>;
  move(idx: number, uci: string, isMate: boolean): Promise<MoveResult>;
  hint(idx: number, level: 1 | 2): Promise<HintResult>;
  reveal(idx: number): Promise<PuzzleState>;
}

export const ROLLOVER_MESSAGE = "A new set started at midnight UTC. Load it to keep playing.";

/**
 * The server always acts on today's set, so once the UTC day changes a move
 * meant for yesterday's puzzle would be checked against a different one.
 * Refuse it on the client instead.
 */
export function liveEngine(day: string, offsetMs = 0): PuzzleEngine {
  const guard = <T>(fn: () => Promise<T>) => {
    if (todayUTC(new Date(Date.now() + offsetMs)) !== day) return Promise.reject(new Error(ROLLOVER_MESSAGE));
    return fn();
  };
  return {
    mode: "live",
    async restore() {
      const run = await api.myRun();
      return run?.puzzles ?? [];
    },
    open: (idx) => guard(() => api.openPuzzle(idx)),
    move: (idx, uci, isMate) => guard(() => api.playMove(idx, uci, isMate)),
    hint: (idx, level) => guard(() => api.useHint(idx, level)),
    reveal: (idx) => guard(() => api.reveal(idx)),
  };
}

const ALT_CASTLE: Record<string, string> = { e1h1: "e1g1", e1a1: "e1c1", e8h8: "e8g8", e8a8: "e8c8" };

export function isAcceptable(uci: string, expected: string, isMate: boolean, isLast: boolean, themes: string[]) {
  return uci === expected || ALT_CASTLE[uci] === expected || (isMate && isLast && themes.includes("mate"));
}

function penalty(s: Pick<PuzzleState, "mistakes" | "hints" | "revealed">) {
  return s.mistakes * PENALTY.mistake + s.hints * PENALTY.hint + (s.revealed ? PENALTY.reveal : 0);
}

export function practiceEngine(set: DailySet): PuzzleEngine {
  const key = `fdcp:practice:${set.day}`;
  const load = (): Record<number, PuzzleState> => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "{}");
    } catch {
      return {};
    }
  };
  const save = (all: Record<number, PuzzleState>) => localStorage.setItem(key, JSON.stringify(all));
  // Practice is only for past sets, which always include positions.
  const setupOf = (idx: number) => set.puzzles[idx].setup ?? "";
  const line = (idx: number) => [setupOf(idx), ...(set.puzzles[idx].solution ?? [])];
  const update = (idx: number, fn: (s: PuzzleState) => PuzzleState) => {
    const all = load();
    const next = fn(all[idx]);
    next.penaltyMs = penalty(next);
    next.serverNow = new Date().toISOString();
    all[idx] = next;
    save(all);
    return next;
  };
  const finish = (s: PuzzleState): PuzzleState => ({
    ...s,
    finished: true,
    elapsedMs: Date.now() - Date.parse(s.openedAt),
    solution: line(s.idx).slice(1),
  });

  return {
    mode: "practice",
    async restore() {
      return Object.values(load());
    },
    async open(idx) {
      const all = load();
      if (all[idx]) return { ...all[idx], serverNow: new Date().toISOString() };
      const s: PuzzleState = {
        idx,
        ply: 1,
        played: [setupOf(idx)],
        mistakes: 0,
        hints: 0,
        revealed: false,
        finished: false,
        openedAt: new Date().toISOString(),
        elapsedMs: null,
        penaltyMs: 0,
        solution: null,
        serverNow: new Date().toISOString(),
      };
      all[idx] = s;
      save(all);
      return s;
    },
    async move(idx, uci, isMate) {
      const full = line(idx);
      const cur = load()[idx];
      if (!cur || cur.finished) return { correct: false, finished: true, state: cur };
      const expected = full[cur.ply];
      const isLast = cur.ply + 1 >= full.length;
      if (!isAcceptable(uci, expected, isMate, isLast, set.puzzles[idx].themes)) {
        return { correct: false, state: update(idx, (s) => ({ ...s, mistakes: s.mistakes + 1 })) };
      }
      if (isLast) {
        const state = update(idx, (s) => finish({ ...s, ply: full.length, played: [...s.played, uci] }));
        return { correct: true, done: true, reply: null, state };
      }
      const reply = full[cur.ply + 1];
      const state = update(idx, (s) => ({ ...s, ply: s.ply + 2, played: [...s.played, expected, reply] }));
      return { correct: true, done: false, reply, state };
    },
    async hint(idx, level) {
      const full = line(idx);
      const state = update(idx, (s) => ({ ...s, hints: s.hints + 1 }));
      const expected = full[state.ply];
      return { from: expected.slice(0, 2), to: level >= 2 ? expected.slice(2, 4) : null, state };
    },
    async reveal(idx) {
      return update(idx, (s) => (s.finished ? s : finish({ ...s, revealed: true })));
    },
  };
}
