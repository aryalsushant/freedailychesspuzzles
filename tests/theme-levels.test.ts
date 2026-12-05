import { describe, expect, it } from "vitest";
import { THEME_LEVELS, levelForTheme } from "@/lib/learn/theme-levels";
import { THEME_HUBS } from "@/lib/theme-hubs";

describe("theme hub → Noob Mode level", () => {
  it.each(Object.keys(THEME_LEVELS))("%s is a hub with a real level", (slug) => {
    expect(THEME_HUBS.some((h) => h.slug === slug)).toBe(true);
    expect(levelForTheme(slug)).not.toBeNull();
  });
  it("names the level and its number", () => {
    expect(levelForTheme("fork")).toMatchObject({ id: "forks", title: "Forks" });
    expect(levelForTheme("zugzwang")).toBeNull();
  });
});
