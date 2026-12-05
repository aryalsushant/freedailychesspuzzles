import { describe, expect, it } from "vitest";
import { START_FEN, dests, materialDiff, material, movesFrom, play, playUci, squaresOf, withTurn } from "@/lib/learn/rules";
import { botMove } from "@/lib/learn/bot";
import { checkMove, checkersOf, playOutcome, starsHint, starsMove, starsStart } from "@/lib/learn/steps";

/** A fixed random source so the bot is repeatable. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe("lesson rules", () => {
  it("moves a lone rook on a board with no kings", () => {
    const m = movesFrom("8/8/8/8/3R4/8/8/8 w - - 0 1", "d4");
    expect(m).toHaveLength(14);
  });

  it("only pawns and knights can move from the starting position", () => {
    const from = [...dests(START_FEN).keys()];
    expect(from).toHaveLength(10);
    expect(from.sort()).toEqual(["a2", "b1", "b2", "c2", "d2", "e2", "f2", "g1", "g2", "h2"]);
  });

  it("withTurn hands the move back and clears en passant", () => {
    const after = play(START_FEN, "e2", "e4")!.fen;
    expect(withTurn(after, "w").split(" ").slice(1, 4)).toEqual(["w", "KQkq", "-"]);
  });

  it("promotes to a queen by default", () => {
    const p = play("8/4P3/8/8/8/8/8/8 w - - 0 1", "e7", "e8")!;
    expect(p.move.promotion).toBe("q");
    expect(squaresOf(p.fen, "w", "q")).toEqual(["e8"]);
  });

  it("counts material", () => {
    expect(material(START_FEN, "w")).toBe(39);
  });
});

describe("move goals", () => {
  it("accepts any mate on the last move of a line", () => {
    const fen = "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1";
    const p = playUci(fen, "a1a8")!;
    expect(checkMove({ type: "line", moves: ["a1a8"] }, fen, p).ok).toBe(true);
    expect(checkMove({ type: "mate" }, fen, p).ok).toBe(true);
  });

  it("knows block, capture and king moves out of check", () => {
    const fen = "4k3/8/8/8/8/8/3PP3/r3K2R w K - 0 1"; // rook on a1 checks along the first rank
    expect(checkersOf(fen)).toEqual(["a1"]);
    const block = playUci(fen, "h1d1");
    expect(block).toBeNull(); // the h1 rook can't pass the king
    const move = playUci(fen, "e1f2")!;
    expect(checkMove({ type: "escape", how: "move" }, fen, move).ok).toBe(true);
    expect(checkMove({ type: "escape", how: "block" }, fen, move).ok).toBe(false);
  });

  it("checks castling flags", () => {
    const fen = "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1";
    expect(checkMove({ type: "castle", side: "k" }, fen, playUci(fen, "e1g1")!).ok).toBe(true);
    expect(checkMove({ type: "castle", side: "k" }, fen, playUci(fen, "e1c1")!).ok).toBe(false);
  });
});

describe("stars", () => {
  it("collects stars and keeps White on move", () => {
    let s = starsStart({ kind: "stars", fen: "8/8/8/8/8/8/8/R7 w - - 0 1", text: "", stars: ["a8", "h8"] });
    s = starsMove(s, "a1", "a8", false)!;
    expect(s.left).toEqual(["h8"]);
    expect(s.fen.split(" ")[1]).toBe("w");
    s = starsMove(s, "a8", "h8", false)!;
    expect(s.left).toEqual([]);
    expect(s.moves).toBe(2);
  });

  it("capture mode counts black pieces left", () => {
    let s = starsStart({ kind: "stars", fen: "8/8/8/8/8/8/p7/R7 w - - 0 1", text: "", capture: true });
    expect(s.left).toEqual(["a2"]);
    s = starsMove(s, "a1", "a2", true)!;
    expect(s.left).toEqual([]);
  });
});

describe("lesson games", () => {
  it("pawn race: first to promote wins", () => {
    const fen = "8/4P3/8/8/8/8/p7/8 w - - 0 1";
    const p = playUci(fen, "e7e8")!;
    expect(playOutcome("promote", p.fen, "w", p, 1)).toBe("win");
  });

  it("checkmate ends a game", () => {
    const fen = "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1";
    const p = playUci(fen, "a1a8")!;
    expect(playOutcome("mate", p.fen, "w", p, 1)).toBe("win");
  });

  it("the bot takes a free queen", () => {
    const fen = "4k3/8/8/3q4/8/8/8/3QK3 b - - 0 1"; // black queen can take on d1? no: d5xd1 is defended by the king
    const free = "4k3/8/8/3q4/8/8/8/3Q3K b - - 0 1"; // queen on d1 undefended
    expect(botMove(free, "fair", { rand: seeded() })).toBe("d5d1");
    expect(botMove(fen, "fair", { rand: seeded() })).not.toBeNull();
  });

  it("a lone king does not walk into mate in one when it can avoid it", () => {
    const mateIn1 = (fen: string) =>
      [...dests(fen).entries()].some(([from, tos]) => tos.some((to) => play(fen, from, to)?.mate));
    for (const fen of ["6k1/8/4K3/8/8/8/8/Q7 b - - 0 1", "k7/8/1K6/8/8/8/8/7R b - - 0 1", "8/8/8/3k4/8/8/8/KQ6 b - - 0 1"]) {
      const safe = [...dests(fen).entries()].some(([from, tos]) => tos.some((to) => !mateIn1(play(fen, from, to)!.fen)));
      if (!safe) continue;
      for (let seed = 1; seed < 6; seed++) {
        const m = botMove(fen, "defend", { rand: seeded(seed) })!;
        expect(mateIn1(playUci(fen, m)!.fen)).toBe(false);
      }
    }
  });

  it("random bot always has a legal move from the start", () => {
    const m = botMove(withTurn(START_FEN, "b"), "random", { rand: seeded(3) });
    expect(m && playUci(withTurn(START_FEN, "b"), m)).toBeTruthy();
  });
});

describe("starsHint", () => {
  const step = (fen: string, stars: string[]) =>
    ({ kind: "stars", text: "", fen, stars }) as unknown as import("@/lib/learn/types").StarsStep;

  it("points straight at a star one move away", () => {
    const s = starsStart(step("8/8/8/8/8/8/8/R7 w - - 0 1", ["a8"]));
    expect(starsHint(s, false, 3)).toEqual(["a1", "a8"]);
  });

  it("starts a shortest path when stars need several moves", () => {
    const s = starsStart(step("8/8/8/8/8/8/8/R7 w - - 0 1", ["a8", "h8"]));
    const first = starsHint(s, false, 2)!;
    // a1-a8 then a8-h8 is the only two-move route
    expect(first).toEqual(["a1", "a8"]);
    const after = starsMove(s, first[0], first[1], false)!;
    expect(starsHint(after, false, 1)).toEqual(["a8", "h8"]);
  });

  it("gives up when the budget is too small", () => {
    const s = starsStart(step("8/8/8/8/8/8/8/N7 w - - 0 1", ["h8"]));
    expect(starsHint(s, false, 1)).toBeNull();
    expect(starsHint(s, false, 6)).not.toBeNull();
  });

  it("works for capture steps", () => {
    const fen = "8/8/8/8/8/8/1p6/B7 w - - 0 1";
    const s = starsStart({ kind: "stars", text: "", fen, capture: true } as unknown as import("@/lib/learn/types").StarsStep);
    expect(starsHint(s, true, 2)).toEqual(["a1", "b2"]);
  });
});

describe("materialDiff", () => {
  it("is even at the start", () => {
    expect(materialDiff(START_FEN)).toEqual({ w: [], b: [], score: 0 });
  });
  it("lists each side's extra pieces and White's lead", () => {
    // Black is missing the queen and two pawns, White a knight and a pawn
    const d = materialDiff("rnb1kbnr/ppp2ppp/8/8/8/8/PPPP1PPP/R1BQKBNR w KQkq - 0 1");
    expect(d.w).toEqual(["q", "p"]);
    expect(d.b).toEqual(["n"]);
    expect(d.score).toBe(9 + 1 - 3);
  });
  it("counts a promoted queen", () => {
    const d = materialDiff("4k3/8/8/8/8/8/8/Q3K2Q w - - 0 1");
    expect(d).toEqual({ w: ["q", "q"], b: [], score: 18 });
  });
});
