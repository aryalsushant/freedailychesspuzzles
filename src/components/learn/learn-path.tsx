"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { FREE_LESSONS, LESSONS, UNITS, isUnlocked, nextLesson } from "@/lib/learn/curriculum";
import { useLearnProgress } from "@/lib/learn/progress";
import type { Lesson } from "@/lib/learn/types";
import { useAuth } from "@/lib/auth";
import { FlameIcon } from "@/components/social/streak-flame";
import { AccountGate } from "./account-gate";
import { LessonIcon, LockIcon, StarIcon, UserIcon } from "./lesson-icon";

/** Sideways offset of each level button, so the path winds like a trail. */
const WIND = [0, 1, 1.6, 1, 0, -1, -1.6, -1];

type NodeState = "done" | "current" | "locked" | "gated";

export function LearnPath() {
  const { done, entries, count, total, needsAccount } = useLearnProgress();
  const { profile } = useAuth();
  const router = useRouter();
  const [gate, setGate] = useState(false);
  const closeGate = useCallback(() => setGate(false), []);

  const next = nextLesson(done);

  // Open the path at the player's next level, as Duolingo does, once they've
  // done a few: the first levels are already on screen.
  const nextRef = useRef<HTMLLIElement>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    if (scrolled.current || count < 3 || !nextRef.current) return;
    scrolled.current = true;
    const box = nextRef.current.getBoundingClientRect();
    if (box.top > window.innerHeight * 0.8) nextRef.current.scrollIntoView({ block: "center" });
  }, [count]);
  const starsEarned = Object.values(entries).reduce((n, e) => n + e.stars, 0);
  const finished = count >= total;
  // the level most worth replaying: fewest stars, earliest first
  const short = LESSONS.filter((l) => done.has(l.id) && (entries[l.id]?.stars ?? 3) < 3);
  const replay = short.reduce<Lesson | null>((best, l) => (!best || entries[l.id].stars < entries[best.id].stars ? l : best), null);

  const stateOf = (l: Lesson): NodeState => {
    if (done.has(l.id)) return "done";
    if (!isUnlocked(l.id, done)) return "locked";
    return needsAccount(l.id) ? "gated" : "current";
  };

  const go = (l: Lesson) => {
    if (needsAccount(l.id)) setGate(true);
    else router.push(`/learn/${l.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6">
      <section className="panel px-5 pb-6 pt-11 text-center sm:px-8">
        <h1 className="plaque plaque-go">Noob Mode</h1>
        <p className="mx-auto max-w-md text-[1.05rem] leading-relaxed text-ink-2">
          Never played chess? Start here. {total} levels, from how the pieces move to a full game.
        </p>
        <div className="mx-auto mt-5 grid max-w-md grid-cols-3 gap-2.5">
          <Stat label="Streak" value={profile?.streak ?? 0} icon={<FlameIcon className="size-5" lit={(profile?.streak ?? 0) > 0} />} />
          <Stat label="Levels" value={`${count}/${total}`} />
          <Stat label="Stars" value={starsEarned} icon={<StarIcon className="size-5" />} />
        </div>
        <div className="meter mx-auto mt-5 max-w-md" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={count} aria-label="Levels done">
          <div className="meter-fill" style={{ width: `${(count / total) * 100}%` }} />
        </div>
        <div className="mt-6">
          {finished ? (
            <Link href="/" className="btn btn-go">
              Play today&apos;s puzzles
            </Link>
          ) : next ? (
            <button type="button" onClick={() => go(next)} className="btn btn-go">
              {count === 0 ? "Start" : `Continue: ${next.title}`}
            </button>
          ) : null}
        </div>
        <p className="mt-3 text-xs text-muted">Each new level counts for your daily streak.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          <Link href="/learn/play" className="btn btn-sm">
            Play the computer
          </Link>
          <Link href="/learn/cheat-sheet" className="btn btn-sm">
            Cheat sheet
          </Link>
        </div>
        {replay && (
          <p className="mt-4 text-sm text-ink-2">
            {short.length === 1 ? "1 level is" : `${short.length} levels are`} short of 3 stars.{" "}
            <Link href={`/learn/${replay.id}`} className="link">
              Replay {replay.title}
            </Link>
          </p>
        )}
      </section>

      {UNITS.map((unit, ui) => (
        <section key={unit.id} className="mt-12" aria-labelledby={`unit-${unit.id}`}>
          <div
            className="card flex items-center gap-4 px-5 py-4"
            style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${unit.color} 88%, white) 0 50%, ${unit.color} 50% 100%)` }}
          >
            <div className="min-w-0 flex-1" style={{ color: unit.ink ?? "#1d1e21" }}>
              <p className="font-display text-sm uppercase tracking-wide opacity-80">Unit {ui + 1}</p>
              <h2 id={`unit-${unit.id}`} className="font-display text-2xl leading-tight">
                {unit.title}
              </h2>
              <p className="text-sm font-medium opacity-90">{unit.blurb}</p>
            </div>
            <span className="font-display tabular shrink-0 rounded-[10px] border-[2.5px] border-ui bg-white px-2.5 py-1 text-sm text-[#2c2e33]">
              {unit.lessons.filter((l) => done.has(l.id)).length}/{unit.lessons.length}
            </span>
          </div>

          <ol className="mt-14 flex flex-col items-center gap-8">
            {unit.lessons.map((l) => {
              const i = LESSONS.indexOf(l);
              const st = stateOf(l);
              return (
                <li
                  key={l.id}
                  ref={next?.id === l.id ? nextRef : undefined}
                  className="scroll-mt-28"
                  style={{ transform: `translateX(${WIND[i % WIND.length] * 3.2}rem)` }}
                >
                  <PathNode
                    lesson={l}
                    state={st}
                    stars={entries[l.id]?.stars ?? 0}
                    color={unit.color}
                    isNext={next?.id === l.id}
                    gateHere={i === FREE_LESSONS && st === "gated"}
                    onGo={() => go(l)}
                  />
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      {finished && (
        <section className="panel mt-14 px-5 pb-6 pt-11 text-center">
          <h2 className="plaque plaque-go">Course done</h2>
          <p className="text-ink-2">You can play a whole game now. Keep sharp with six new puzzles every day.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Link href="/" className="btn btn-go">
              Today&apos;s puzzles
            </Link>
            <Link href="/learn/play" className="btn">
              Play the computer
            </Link>
          </div>
        </section>
      )}

      <AccountGate open={gate} onClose={closeGate} done={count} />
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="well px-2 py-2.5">
      <p className="label">{label}</p>
      <p className="font-display tabular mt-0.5 flex items-center justify-center gap-1.5 text-2xl text-ink">
        {icon}
        {value}
      </p>
    </div>
  );
}

function PathNode({
  lesson,
  state,
  stars,
  color,
  isNext,
  gateHere,
  onGo,
}: {
  lesson: Lesson;
  state: NodeState;
  stars: number;
  color: string;
  isNext: boolean;
  gateHere: boolean;
  onGo: () => void;
}) {
  const face =
    state === "done"
      ? "linear-gradient(180deg, #f2d873 0 50%, #e0bc45 50% 100%)"
      : state === "current"
        ? `linear-gradient(180deg, color-mix(in srgb, ${color} 80%, white) 0 50%, ${color} 50% 100%)`
        : "linear-gradient(180deg, #d9dce1 0 50%, #c8ccd2 50% 100%)";
  const label = `${lesson.title}: ${
    state === "done" ? `done, ${stars} of 3 stars` : state === "locked" ? "locked" : state === "gated" ? "needs an account" : "start"
  }`;
  const bubble = isNext ? (state === "gated" ? "Sign up" : "Start") : gateHere ? "Sign up" : null;

  return (
    <div className="relative flex w-28 flex-col items-center">
      {bubble && (
        <span className="font-display absolute -top-9 z-10 animate-rise whitespace-nowrap rounded-[10px] border-[2.5px] border-ui bg-white px-3 py-1 text-sm uppercase tracking-wide text-[#2c2e33] shadow-[0_3px_0_var(--ui)] after:absolute after:left-1/2 after:top-full after:-translate-x-1/2 after:border-x-[7px] after:border-t-[7px] after:border-x-transparent after:border-t-[var(--ui)] after:content-['']">
          {bubble}
        </span>
      )}
      <button
        type="button"
        onClick={onGo}
        disabled={state === "locked"}
        aria-label={label}
        className={`relative grid size-[4.75rem] place-items-center rounded-full border-[3px] border-ui text-[#2c2e33] transition-transform active:translate-y-[3px] disabled:cursor-not-allowed ${
          isNext && state !== "gated" ? "ring-4 ring-[color-mix(in_srgb,var(--good)_45%,transparent)] ring-offset-4 ring-offset-[var(--paper)]" : ""
        }`}
        style={{ background: face, boxShadow: "inset 0 3px 0 rgb(255 255 255 / 0.45), 0 5px 0 var(--ui)" }}
      >
        {state === "locked" ? (
          <LockIcon className="size-7 text-[#8a8f97]" />
        ) : state === "gated" ? (
          <UserIcon className="size-8 text-[#6b7079]" />
        ) : (
          <LessonIcon icon={lesson.icon} className="size-11 drop-shadow-[0_2px_0_rgba(0,0,0,0.25)]" />
        )}
      </button>
      {state === "done" && (
        <span className="mt-1.5 flex gap-0.5" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <StarIcon key={n} className="size-4" on={n <= stars} />
          ))}
        </span>
      )}
      <span className={`mt-1.5 text-center text-sm font-semibold leading-tight ${state === "locked" ? "text-muted" : "text-ink"}`}>
        {lesson.title}
      </span>
    </div>
  );
}
