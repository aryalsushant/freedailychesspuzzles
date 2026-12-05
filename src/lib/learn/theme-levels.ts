import { getLesson } from "./curriculum";

/** Puzzle theme hub → the Noob Mode level that teaches the idea from scratch. */
export const THEME_LEVELS: Record<string, string> = {
  beginner: "board",
  "mate-in-1": "mate-in-one",
  fork: "forks",
  pin: "pins",
  skewer: "pins",
  promotion: "promotion",
};

export function levelForTheme(slug: string) {
  const id = THEME_LEVELS[slug];
  const found = id ? getLesson(id) : undefined;
  return found ? { id, title: found.lesson.title, number: found.index + 1 } : null;
}
