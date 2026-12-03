import { describe, expect, it } from "vitest";
import { reachable } from "@/components/player/progress-rail";
import type { PuzzleState } from "@/lib/types";

const done = (idx: number) => ({ idx, finished: true }) as PuzzleState;
const open = (idx: number) => ({ idx, finished: false }) as PuzzleState;

describe("reachable", () => {
  it("only allows the first puzzle at the start", () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => reachable(6, {}, i))).toEqual([true, false, false, false, false, false]);
  });
  it("allows finished puzzles for review plus the next one", () => {
    const states = { 0: done(0), 1: done(1), 2: open(2) };
    expect([0, 1, 2, 3, 4, 5].map((i) => reachable(6, states, i))).toEqual([true, true, true, false, false, false]);
  });
  it("allows everything once the set is finished", () => {
    const states = Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [i, done(i)]));
    expect([0, 1, 2, 3, 4, 5].every((i) => reachable(6, states, i))).toBe(true);
  });
});
