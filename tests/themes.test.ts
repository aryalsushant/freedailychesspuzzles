import { describe, expect, it } from "vitest";
import { themeFromSlug, themeLabel, themeSlug } from "@/lib/themes";

describe("themes", () => {
  it.each([
    ["mateIn2", "mate-in-2"],
    ["backRankMate", "back-rank-mate"],
    ["xRayAttack", "x-ray-attack"],
    ["attackingF2F7", "attacking-f2-f7"],
    ["fork", "fork"],
  ])("%s <-> %s", (key, slug) => {
    expect(themeSlug(key)).toBe(slug);
    expect(themeFromSlug(slug)).toBe(key);
  });

  it("labels known and unknown themes", () => {
    expect(themeLabel("mateIn1")).toBe("Mate in 1");
    expect(themeLabel("someNewTheme")).toBe("Some New Theme");
  });

  it("rejects unknown slugs", () => {
    expect(themeFromSlug("not-a-theme")).toBeNull();
  });
});
