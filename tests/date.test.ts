import { describe, expect, it } from "vitest";
import { addDays, daysBetween, formatClock, isISODate, msUntilNextSet, setNumber, todayUTC } from "@/lib/date";

describe("date helpers", () => {
  it("formats clocks", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(83_400)).toBe("1:23");
    expect(formatClock(3_723_000)).toBe("1:02:03");
    expect(formatClock(null)).toBe("–:––");
    expect(formatClock(-5)).toBe("0:00");
  });

  it("validates ISO dates strictly", () => {
    expect(isISODate("2026-12-03")).toBe(true);
    expect(isISODate("2026-02-30")).toBe(false);
    expect(isISODate("2026-1-3")).toBe(false);
    expect(isISODate("hello")).toBe(false);
  });

  it("does day arithmetic in UTC", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(daysBetween("2026-06-01", "2026-12-03")).toBe(185);
  });

  it("numbers sets from the first day", () => {
    expect(setNumber("2026-06-01")).toBe(1);
    expect(setNumber("2026-12-03")).toBe(186);
  });

  it("uses the UTC day and counts down to UTC midnight", () => {
    const t = Date.UTC(2026, 11, 3, 23, 59, 30);
    expect(todayUTC(new Date(t))).toBe("2026-12-03");
    expect(msUntilNextSet(t)).toBe(30_000);
  });
});
