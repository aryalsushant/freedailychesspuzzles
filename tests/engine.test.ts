import { beforeEach, describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { isAcceptable, practiceEngine } from "@/components/player/engine";
import { applyUci, uciLineToSan } from "@/lib/chess-utils";
import type { DailySet } from "@/lib/types";

// minimal localStorage for the practice engine
const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
} as Storage;

// Real puzzle from today's seed: Qxg7+ Kxg7 Rxf5
const PUZZLE = {
  idx: 0,
  id: "SZXGi",
  fen: "5rk1/1p1q4/p2p1n1Q/5r2/P1p5/2N5/1P4PP/R4R1K b - - 0 28",
  setup: "d7g7",
  userMoves: 2,
  rating: 932,
  themes: ["advantage", "middlegame", "short"],
  openingTags: [],
  slot: 1,
  gameUrl: null,
  solution: ["h6g7", "g8g7", "f1f5"],
};

const set: DailySet = {
  day: "2026-12-01",
  number: 184,
  isToday: false,
  serverNow: "",
  puzzles: [0, 1, 2, 3, 4, 5].map((i) => ({ ...PUZZLE, idx: i, slot: i + 1 })),
};

describe("move acceptance", () => {
  it("accepts the exact move", () => {
    expect(isAcceptable("h6g7", "h6g7", false, false, [])).toBe(true);
  });
  it("accepts king-takes-rook castling notation", () => {
    expect(isAcceptable("e1h1", "e1g1", false, false, [])).toBe(true);
    expect(isAcceptable("e8a8", "e8c8", false, false, [])).toBe(true);
  });
  it("accepts any mate only on the final move of a mating puzzle", () => {
    expect(isAcceptable("a1a8", "b1b8", true, true, ["mate", "mateIn2"])).toBe(true);
    expect(isAcceptable("a1a8", "b1b8", true, false, ["mate"])).toBe(false);
    expect(isAcceptable("a1a8", "b1b8", true, true, ["crushing"])).toBe(false);
  });
  it("rejects other moves", () => {
    expect(isAcceptable("h6h7", "h6g7", false, false, [])).toBe(false);
  });
});

describe("puzzle data", () => {
  it("the setup and solution are legal", () => {
    expect(uciLineToSan(PUZZLE.fen, [PUZZLE.setup, ...PUZZLE.solution])).toEqual(["Qg7", "Qxg7+", "Kxg7", "Rxf5"]);
  });
  it("the solver plays the side to move after the setup", () => {
    const c = new Chess(PUZZLE.fen);
    applyUci(c, PUZZLE.setup);
    expect(c.turn()).toBe("w");
  });
});

describe("practice engine", () => {
  beforeEach(() => store.clear());

  it("plays a puzzle through with a mistake", async () => {
    const e = practiceEngine(set);
    const s0 = await e.open(0);
    expect(s0.ply).toBe(1);
    expect(s0.played).toEqual(["d7g7"]);

    const wrong = await e.move(0, "h6h7", false);
    expect(wrong.correct).toBe(false);
    expect(wrong.state.mistakes).toBe(1);
    expect(wrong.state.penaltyMs).toBe(10_000);

    const good = await e.move(0, "h6g7", false);
    expect(good).toMatchObject({ correct: true, done: false, reply: "g8g7" });
    expect(good.state.ply).toBe(3);

    const last = await e.move(0, "f1f5", false);
    expect(last).toMatchObject({ correct: true, done: true });
    expect(last.state.finished).toBe(true);
    expect(last.state.solution).toEqual(PUZZLE.solution);
  });

  it("gives two-step hints with penalties", async () => {
    const e = practiceEngine(set);
    await e.open(1);
    const h1 = await e.hint(1, 1);
    expect(h1).toMatchObject({ from: "h6", to: null });
    const h2 = await e.hint(1, 2);
    expect(h2).toMatchObject({ from: "h6", to: "g7" });
    expect(h2.state.penaltyMs).toBe(30_000);
  });

  it("reveals the solution and marks the puzzle failed", async () => {
    const e = practiceEngine(set);
    await e.open(2);
    const s = await e.reveal(2);
    expect(s).toMatchObject({ revealed: true, finished: true, penaltyMs: 60_000 });
    expect(s.solution).toEqual(PUZZLE.solution);
  });

  it("restores progress", async () => {
    const e = practiceEngine(set);
    await e.open(0);
    await e.move(0, "h6g7", false);
    const restored = await practiceEngine(set).restore();
    expect(restored).toHaveLength(1);
    expect(restored[0].ply).toBe(3);
  });
});

describe("live engine rollover guard", () => {
  it("refuses moves once the UTC day has changed", async () => {
    const { liveEngine, ROLLOVER_MESSAGE } = await import("@/components/player/engine");
    const e = liveEngine("2000-01-01");
    await expect(e.move(0, "e2e4", false)).rejects.toThrow(ROLLOVER_MESSAGE);
    await expect(e.hint(0, 1)).rejects.toThrow(ROLLOVER_MESSAGE);
    await expect(e.reveal(0)).rejects.toThrow(ROLLOVER_MESSAGE);
  });
});
