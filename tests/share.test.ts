import { describe, expect, it } from "vitest";
import { outcomeOf, shareText, totalMs } from "@/lib/share";
import type { PuzzleState } from "@/lib/types";

function st(over: Partial<PuzzleState>): PuzzleState {
  return {
    idx: 0, ply: 2, played: [], mistakes: 0, hints: 0, revealed: false, finished: true,
    openedAt: "2026-12-03T00:00:00Z", elapsedMs: 20_000, penaltyMs: 0, solution: [], serverNow: "",
    ...over,
  };
}

describe("share", () => {
  const states = [
    st({ idx: 0 }),
    st({ idx: 1, mistakes: 1, penaltyMs: 10_000 }),
    st({ idx: 2, hints: 1, penaltyMs: 15_000 }),
    st({ idx: 3, revealed: true, penaltyMs: 60_000 }),
    st({ idx: 4 }),
    undefined,
  ];

  it("classifies outcomes", () => {
    expect(states.map(outcomeOf)).toEqual(["clean", "assisted", "assisted", "failed", "clean", "open"]);
  });

  it("sums time with penalties for finished puzzles only", () => {
    expect(totalMs(states)).toBe(5 * 20_000 + 85_000);
  });

  it("builds a spoiler-free share text", () => {
    const text = shareText({ number: 186, states, streak: 4, rank: { rank: 3, of: 40 } });
    expect(text.split("\n")).toEqual([
      "Daily Chess Puzzles #186 · 4/6 · 3:05",
      "🟩🟨🟨🟥🟩⬜",
      "🔥 4-day streak · Top 8% today",
      "freedailychesspuzzles.com",
    ]);
  });

  it("omits brag lines when there is nothing to brag about", () => {
    const text = shareText({ number: 1, states: [], streak: 1, rank: { rank: 9, of: 10 } });
    expect(text).not.toContain("streak");
    expect(text).not.toContain("Top");
  });
});

describe("share codes", async () => {
  const { decodeResult, encodeResult, dayOfSet } = await import("@/lib/share-code");
  const states = [
    st({ idx: 0 }),
    st({ idx: 1, mistakes: 1, penaltyMs: 10_000 }),
    st({ idx: 2, revealed: true, penaltyMs: 60_000 }),
    st({ idx: 3 }),
    st({ idx: 4 }),
    undefined,
  ];

  it("round-trips a result", () => {
    const code = encodeResult({ number: 186, states, streak: 12 });
    expect(code).toBe("186-cafcco-170-s12");
    expect(decodeResult(code)).toEqual({
      number: 186,
      outcomes: ["clean", "assisted", "failed", "clean", "clean", "open"],
      seconds: 170,
      streak: 12,
    });
  });

  it("leaves out a one-day streak", () => {
    expect(encodeResult({ number: 3, states, streak: 1 })).toBe("3-cafcco-170");
  });

  it("rejects malformed codes", () => {
    for (const bad of ["", "186", "186-cafcc-170", "186-cafccx-170", "0-cccccc-1", "186-cccccc-1-s", "../etc"]) {
      expect(decodeResult(bad)).toBeNull();
    }
  });

  it("maps set numbers back to days", () => {
    expect(dayOfSet(1)).toBe("2026-06-01");
    expect(dayOfSet(186)).toBe("2026-12-03");
  });
});
