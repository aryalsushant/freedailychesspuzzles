import { LESSONS, getLesson } from "@/lib/learn/curriculum";
import { START_FEN } from "@/lib/learn/rules";
import { OG_SIZE, ogColor, renderLessonCard } from "@/lib/og";

export const alt = "A Noob Mode chess lesson";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return LESSONS.map((l) => ({ lesson: l.id }));
}

export default async function Image({ params }: { params: Promise<{ lesson: string }> }) {
  const found = getLesson((await params).lesson);
  // the first position the level shows that isn't the plain starting position
  const fens = found?.lesson.steps.map((s) => ("fen" in s ? s.fen : undefined)).filter((f): f is string => !!f) ?? [];
  const fen = fens.find((f) => f.split(" ")[0] !== START_FEN.split(" ")[0] && !/^8\/8\/8\/8\/8\/8\/8\/8/.test(f)) ?? fens[0];
  return renderLessonCard({
    plaque: found ? `Level ${found.index + 1}` : "Noob Mode",
    headline: found?.lesson.title ?? "Noob Mode",
    sub: found?.lesson.blurb ?? "Learn chess from zero.",
    fen: fen ?? START_FEN,
    color: ogColor(found?.unit.color ?? ""),
    progress: found ? (found.index + 1) / LESSONS.length : 0,
  });
}
