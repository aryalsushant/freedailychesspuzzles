import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LESSONS, getLesson } from "@/lib/learn/curriculum";
import { LessonPlayer } from "@/components/learn/lesson-player";

type Params = { lesson: string };

export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams(): Params[] {
  return LESSONS.map((l) => ({ lesson: l.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const found = getLesson((await params).lesson);
  if (!found) return { title: "Level not found", robots: { index: false } };
  return {
    title: `${found.lesson.title}: Learn Chess, Level ${found.index + 1}`,
    description: `Noob Mode level ${found.index + 1} of ${LESSONS.length}: ${found.lesson.blurb}. A short, hands-on chess lesson for complete beginners.`,
    alternates: { canonical: `/learn/${found.lesson.id}` },
  };
}

export default async function LessonPage({ params }: { params: Promise<Params> }) {
  const { lesson } = await params;
  if (!getLesson(lesson)) notFound();
  return <LessonPlayer lessonId={lesson} />;
}
