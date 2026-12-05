import { LESSONS } from "@/lib/learn/curriculum";
import { START_FEN } from "@/lib/learn/rules";
import { OG, OG_SIZE, renderLessonCard } from "@/lib/og";

export const alt = "Noob Mode: learn chess from zero, from the starting position to a full game";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return renderLessonCard({
    plaque: "Noob Mode",
    headline: "Learn chess from zero",
    sub: `${LESSONS.length} short levels, from the first move to a full game.`,
    fen: START_FEN,
    color: OG.good,
    progress: 0.1,
  });
}
