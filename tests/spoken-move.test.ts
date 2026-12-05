import { describe, expect, it } from "vitest";
import { spokenSan } from "@/lib/spoken-move";

describe("spokenSan", () => {
  it.each([
    ["e4", "pawn to e4"],
    ["Nf3", "knight to f3"],
    ["Nxf6+", "knight takes f6, check"],
    ["exd5", "e pawn takes d5"],
    ["Nbd2", "knight from b to d2"],
    ["R1e2", "rook from 1 to e2"],
    ["Qh5#", "queen to h5, checkmate"],
    ["O-O", "castles kingside"],
    ["O-O-O+", "castles queenside, check"],
    ["e8=Q", "pawn to e8 and becomes a queen"],
    ["fxg1=N#", "f pawn takes g1 and becomes a knight, checkmate"],
  ])("%s → %s", (san, words) => expect(spokenSan(san)).toBe(words));

  it("returns anything it doesn't understand unchanged", () => {
    expect(spokenSan("--")).toBe("--");
  });
});
