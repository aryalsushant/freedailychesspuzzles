import type { Lesson, Unit } from "../types";
import { unit1 } from "./unit1";
import { unit2 } from "./unit2";
import { unit3 } from "./unit3";
import { unit4 } from "./unit4";
import { unit5 } from "./unit5";
import { unit6 } from "./unit6";
import { unit7 } from "./unit7";
import { unit8 } from "./unit8";

export const UNITS: Unit[] = [unit1, unit2, unit3, unit4, unit5, unit6, unit7, unit8];

/** Every level in order. */
export const LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons);

/** Guests can play this many levels; the next one asks for an account. */
export const FREE_LESSONS = 2;

export function lessonIndex(id: string): number {
  return LESSONS.findIndex((l) => l.id === id);
}

export function getLesson(id: string): { lesson: Lesson; unit: Unit; index: number } | null {
  const index = lessonIndex(id);
  if (index < 0) return null;
  const lesson = LESSONS[index];
  const unit = UNITS.find((u) => u.lessons.includes(lesson))!;
  return { lesson, unit, index };
}

/** The first level not yet done, or null when the course is finished. */
export function nextLesson(done: Set<string>): Lesson | null {
  return LESSONS.find((l) => !done.has(l.id)) ?? null;
}

/** A level opens once every level before it is done. */
export function isUnlocked(id: string, done: Set<string>): boolean {
  const i = lessonIndex(id);
  return i >= 0 && LESSONS.slice(0, i).every((l) => done.has(l.id));
}
