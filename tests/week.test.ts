import { describe, expect, it } from "vitest";
import { weekStart } from "@/lib/date";

// Same cases as the SQL week_start() check: weeks run Saturday to Friday (UTC).
describe("weekStart", () => {
  it.each([
    ["2026-12-04", "2026-11-28"], // Friday ends the previous week
    ["2026-12-05", "2026-12-05"], // Saturday starts a week
    ["2026-12-06", "2026-12-05"],
    ["2026-12-09", "2026-12-05"],
    ["2026-12-11", "2026-12-05"], // Friday
    ["2026-12-12", "2026-12-12"],
    ["2027-01-01", "2026-12-26"], // across a year boundary
  ])("%s starts on %s", (day, start) => {
    expect(weekStart(day)).toBe(start);
  });
});
