import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { PLACEHOLDER_FEN } from "@/lib/chess";

describe("PLACEHOLDER_FEN", () => {
  // The player builds a Chess instance from it while today's position is
  // hidden; an invalid FEN throws and crashes the page.
  it("is a position chess.js accepts", () => {
    expect(() => new Chess(PLACEHOLDER_FEN)).not.toThrow();
  });
});
