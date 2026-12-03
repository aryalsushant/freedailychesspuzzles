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
  { slot: 1, label: "Beginner", short: "I" },
  { slot: 2, label: "Easy", short: "II" },
  { slot: 3, label: "Intermediate", short: "III" },
  { slot: 4, label: "Advanced", short: "IV" },
  { slot: 5, label: "Expert", short: "V" },
  { slot: 6, label: "Master", short: "VI" },
] as const;

/** Time penalties, in ms. Keep in sync with public.penalty_ms(). */
export const PENALTY = { mistake: 10_000, hint: 15_000, reveal: 60_000 } as const;
