import { describe, expect, it } from "vitest";
import { shareText } from "@/lib/learn/share";

describe("shareText", () => {
  it("names the level, shows its stars and links to it", () => {
    expect(shareText(4, "Knights", 2, "knight")).toBe(
      "Free Daily Chess Puzzles, Noob Mode\nLevel 5: Knights ★★☆\nhttps://freedailychesspuzzles.com/learn/knight",
    );
  });
  it("handles no stars and full marks", () => {
    expect(shareText(0, "The board", 3, "board")).toContain("★★★");
    expect(shareText(0, "The board", 0, "board")).toContain("☆☆☆");
  });
});
