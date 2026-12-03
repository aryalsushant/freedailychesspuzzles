export const SITE = {
  name: "Free Daily Chess Puzzles",
  shortName: "Daily Chess",
  domain: "freedailychesspuzzles.com",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://freedailychesspuzzles.com").replace(/\/$/, ""),
  description:
    "Solve six free chess puzzles every day, from mate in 1 to master level. Same puzzles for everyone, like Wordle. Keep your streak, race the daily leaderboard and share your score.",
  /** Set #1 was played on this day (UTC). */
  firstDay: "2026-06-01",
} as const;

export const PUZZLES_PER_DAY = 6;

export const SLOTS = [
  { slot: 1, label: "Beginner", short: "I", color: "var(--lvl-1)" },
  { slot: 2, label: "Easy", short: "II", color: "var(--lvl-2)" },
  { slot: 3, label: "Intermediate", short: "III", color: "var(--lvl-3)" },
  { slot: 4, label: "Advanced", short: "IV", color: "var(--lvl-4)" },
  { slot: 5, label: "Expert", short: "V", color: "var(--lvl-5)" },
  { slot: 6, label: "Master", short: "VI", color: "var(--lvl-6)" },
] as const;

/** Time penalties, in ms. Keep in sync with public.penalty_ms(). */
export const PENALTY = { mistake: 10_000, hint: 15_000, reveal: 60_000 } as const;
