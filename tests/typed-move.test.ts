import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { parseSquare, parseTypedMove } from "@/lib/typed-move";
import { load } from "@/lib/learn/rules";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const at = (fen: string) => () => new Chess(fen);

describe("parseTypedMove", () => {
  it("reads notation, lowercase pieces and coordinates", () => {
    expect(parseTypedMove(at(START), "Nf3")).toEqual({ from: "g1", to: "f3" });
    expect(parseTypedMove(at(START), "nf3")).toEqual({ from: "g1", to: "f3" });
    expect(parseTypedMove(at(START), "e4")).toEqual({ from: "e2", to: "e4" });
    expect(parseTypedMove(at(START), "g1f3")).toEqual({ from: "g1", to: "f3" });
    expect(parseTypedMove(at(START), "e2-e4")).toEqual({ from: "e2", to: "e4" });
  });

  it("reads castling with zeros or letters", () => {
    const fen = "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1";
    expect(parseTypedMove(at(fen), "O-O")).toEqual({ from: "e1", to: "g1" });
    expect(parseTypedMove(at(fen), "0-0-0")).toEqual({ from: "e1", to: "c1" });
    expect(parseTypedMove(at(fen), "o-o")).toEqual({ from: "e1", to: "g1" });
  });

  it("tells a b-pawn from a bishop", () => {
    const fen = "4k3/8/8/8/8/8/1P6/2B1K3 w - - 0 1";
    expect(parseTypedMove(at(fen), "b4")).toEqual({ from: "b2", to: "b4" });
    expect(parseTypedMove(at(fen), "bd2")).toEqual({ from: "c1", to: "d2" });
  });

  it("reads promotions", () => {
    const fen = "4k3/1P6/8/8/8/8/8/4K3 w - - 0 1";
    expect(parseTypedMove(at(fen), "b8=Q")).toEqual({ from: "b7", to: "b8", promotion: "q" });
    expect(parseTypedMove(at(fen), "b7b8n")).toEqual({ from: "b7", to: "b8", promotion: "n" });
  });

  it("works on lesson boards without kings", () => {
    expect(parseTypedMove(() => load("8/8/8/8/3R4/8/8/8 w - - 0 1"), "Rd8")).toEqual({ from: "d4", to: "d8" });
  });

  it("rejects illegal and nonsense input", () => {
    expect(parseTypedMove(at(START), "e5")).toBeNull();
    expect(parseTypedMove(at(START), "hello")).toBeNull();
    expect(parseTypedMove(at(START), "e2e5")).toBeNull();
  });
});

describe("parseSquare", () => {
  it("reads squares", () => {
    expect(parseSquare("e4")).toBe("e4");
    expect(parseSquare(" H8 ")).toBe("h8");
    expect(parseSquare("i9")).toBeNull();
    expect(parseSquare("e")).toBeNull();
  });
});
