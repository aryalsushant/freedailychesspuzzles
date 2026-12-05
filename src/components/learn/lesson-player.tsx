"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getLesson, isUnlocked, LESSONS } from "@/lib/learn/curriculum";
import { starsFor, useLearnProgress, type CompleteResult } from "@/lib/learn/progress";
import type { Step } from "@/lib/learn/types";
import { play as sfx, unlockAudio } from "@/lib/sound";
import { useAuth } from "@/lib/auth";
import { shareText } from "@/lib/learn/share";
import { SoundToggle } from "@/components/player/sound-toggle";
import { FlameIcon } from "@/components/social/streak-flame";
import { AuthBox } from "@/app/account/account-view";
import {
  infoView, useChoice, useMove, usePlace, usePlay, useStars, useTap, type StepApi,
} from "./step-views";
import { LessonIcon, StarIcon } from "./lesson-icon";

type Feedback =
  | { tone: "good"; note?: string }
  | { tone: "bad"; note: string; retry: boolean }
  | null;

const PRAISE = ["Nice!", "Correct!", "Good job!", "That's it!", "Well played!", "Exactly!"];

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const found = getLesson(lessonId);
  const progress = useLearnProgress();
  const { ready } = progress;

  if (!found) return null;
  if (!ready) return <div className="min-h-[70vh]" aria-busy="true" />;
  if (!isUnlocked(lessonId, progress.done)) return <Locked />;
  if (progress.needsAccount(lessonId)) return <NeedAccount done={progress.count} />;
  return <Runner key={lessonId} lessonId={lessonId} />;
}

function Runner({ lessonId }: { lessonId: string }) {
  const { lesson, unit, index } = getLesson(lessonId)!;
  const progress = useLearnProgress();
  const [stepIdx, setStepIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [toast, setToast] = useState<{ note: string; key: number } | null>(null);
  const [mount, setMount] = useState(0);
  const [result, setResult] = useState<(CompleteResult & { stars: number }) | null>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const [quitting, setQuitting] = useState(false);

  const step = lesson.steps[stepIdx];
  const total = lesson.steps.length;

  const api: StepApi = {
    misses,
    done: (note) => {
      setFeedback({ tone: "good", note });
    },
    wrong: (note, opts) => {
      setMistakes((m) => m + 1);
      setMisses((m) => m + 1);
      if (opts?.retry) setFeedback({ tone: "bad", note: note ?? "Try again.", retry: true });
      else if (note) setToast({ note, key: Date.now() });
    },
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // keyboard: Enter continues
  useEffect(() => {
    if (feedback) continueRef.current?.focus();
  }, [feedback]);

  const finish = useCallback(async () => {
    const stars = starsFor(mistakes);
    sfx("complete");
    const r = await progress.complete(lesson.id, stars);
    setResult({ ...r, stars });
  }, [mistakes, progress, lesson.id]);

  const next = () => {
    unlockAudio();
    if (feedback?.tone === "bad") {
      setFeedback(null);
      setMount((m) => m + 1);
      return;
    }
    setFeedback(null);
    setToast(null);
    setMisses(0);
    if (stepIdx + 1 >= total) void finish();
    else setStepIdx((i) => i + 1);
  };

  if (result) return <Complete lessonId={lesson.id} result={result} mistakes={mistakes} />;

  const pct = ((stepIdx + (feedback?.tone === "good" ? 1 : 0)) / total) * 100;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-44 pt-4 sm:px-6">
      <div className="flex items-center gap-3">
        <Link
          href="/learn"
          className="ibtn"
          aria-label="Leave the level"
          onClick={(e) => {
            // a few steps in, check first: leaving starts the level over
            if (stepIdx < 2) return;
            e.preventDefault();
            setQuitting(true);
          }}
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" aria-hidden="true">
            <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
          </svg>
        </Link>
        <QuitDialog open={quitting} onStay={() => setQuitting(false)} done={stepIdx} total={total} />
        <div className="meter flex-1" role="progressbar" aria-label="Level progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={stepIdx}>
          <div className="meter-fill transition-[width] duration-500" style={{ width: `${Math.max(pct, 3)}%` }} />
        </div>
        <SoundToggle />
      </div>
      <p className="label mt-3 flex items-center gap-2">
        <span className="inline-block size-3 rounded-full border-2 border-ui" style={{ background: unit.color }} />
        Level {index + 1} · {lesson.title}
      </p>

      <StepRunner key={`${stepIdx}:${mount}`} step={step} api={api} />

      {toast && !feedback && (
        <div key={toast.key} role="status" className="fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
          <p className="animate-rise rounded-[12px] border-[2.5px] border-ui bg-card px-4 py-2.5 text-center font-semibold text-bad shadow-[0_4px_0_var(--ui)]">
            {toast.note}
          </p>
        </div>
      )}

      {(feedback || step.kind === "info") && (
        <FeedbackBar
          feedback={feedback ?? { tone: "good" }}
          neutral={!feedback}
          last={stepIdx + 1 >= total}
          onNext={next}
          buttonRef={continueRef}
        />
      )}
    </div>
  );
}

function StepRunner({ step, api }: { step: Step; api: StepApi }) {
  switch (step.kind) {
    case "info":
      return <Layout {...infoView(step)} />;
    case "tap":
      return <TapRunner step={step} api={api} />;
    case "choice":
      return <ChoiceRunner step={step} api={api} />;
    case "place":
      return <PlaceRunner step={step} api={api} />;
    case "stars":
      return <StarsRunner step={step} api={api} />;
    case "move":
      return <MoveRunner step={step} api={api} />;
    case "play":
      return <PlayRunner step={step} api={api} />;
  }
}

type R<S> = { step: S; api: StepApi };
const TapRunner = ({ step, api }: R<Extract<Step, { kind: "tap" }>>) => <Layout {...useTap(step, api)} />;
const ChoiceRunner = ({ step, api }: R<Extract<Step, { kind: "choice" }>>) => <Layout {...useChoice(step, api)} />;
const PlaceRunner = ({ step, api }: R<Extract<Step, { kind: "place" }>>) => <Layout {...usePlace(step, api)} />;
const StarsRunner = ({ step, api }: R<Extract<Step, { kind: "stars" }>>) => <Layout {...useStars(step, api)} />;
const MoveRunner = ({ step, api }: R<Extract<Step, { kind: "move" }>>) => <Layout {...useMove(step, api)} />;
const PlayRunner = ({ step, api }: R<Extract<Step, { kind: "play" }>>) => <Layout {...usePlay(step, api)} />;

function Layout({ board, text }: { board: React.ReactNode; text: React.ReactNode }) {
  return (
    <div className="mt-4 grid items-start gap-5 lg:mt-6 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:gap-8">
      <div className="card animate-rise px-5 py-5 sm:px-6 lg:order-2 lg:py-7">{text}</div>
      <div className="lg:order-1">{board}</div>
    </div>
  );
}

function FeedbackBar({
  feedback,
  neutral,
  last,
  onNext,
  buttonRef,
}: {
  feedback: NonNullable<Feedback>;
  neutral: boolean;
  last: boolean;
  onNext: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const good = feedback.tone === "good";
  const [praise] = useState(() => PRAISE[Math.floor(Math.random() * PRAISE.length)]);
  const bg = neutral ? "var(--card)" : good ? "color-mix(in srgb, var(--good) 22%, var(--card))" : "color-mix(in srgb, var(--bad) 18%, var(--card))";
  return (
    <div
      role={neutral ? undefined : "status"}
      className={`fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-ui ${neutral ? "" : "animate-rise"}`}
      style={{ background: bg }}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6 sm:py-5">
        {!neutral && (
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className="grid size-11 shrink-0 place-items-center rounded-full border-[2.5px] border-ui text-white shadow-[0_3px_0_var(--ui)]"
              style={{ background: good ? "var(--good)" : "var(--bad)" }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
                {good ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />}
              </svg>
            </span>
            <div className="min-w-0">
              <p className="font-display text-xl leading-tight" style={{ color: good ? "var(--good)" : "var(--bad)" }}>
                {good ? praise : "Not quite"}
              </p>
              {feedback.note && <p className="text-[0.95rem] leading-snug text-ink">{feedback.note}</p>}
            </div>
          </div>
        )}
        <button
          ref={buttonRef}
          type="button"
          onClick={onNext}
          className={`btn ${good ? "btn-go" : "btn-danger"} w-full sm:ml-auto sm:w-auto sm:min-w-44`}
        >
          {!good ? "Try again" : last ? "Finish" : "Continue"}
        </button>
      </div>
    </div>
  );
}

function Complete({
  lessonId,
  result,
  mistakes,
}: {
  lessonId: string;
  result: CompleteResult & { stars: number };
  mistakes: number;
}) {
  const { lesson, index } = getLesson(lessonId)!;
  const { profile, isAnonymous } = useAuth();
  const progress = useLearnProgress();
  const after = LESSONS[index + 1] ?? null;
  const gated = !!after && (progress.needsAccount(after.id) || result.needAccount);
  const streak = result.streak ?? profile?.streak ?? null;
  // Enter goes straight on to the next level, as Continue did during the level
  const primary = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    primary.current?.focus();
  }, []);

  return (
    <div className="mx-auto max-w-lg px-4 pb-16 pt-8 sm:pt-12">
      <section className="panel px-5 pb-7 pt-12 text-center sm:px-8">
        <h1 className="plaque plaque-go">Level done</h1>
        <div className="mx-auto grid size-24 animate-squash place-items-center rounded-full border-[3px] border-ui shadow-[inset_0_3px_0_rgb(255_255_255/0.45),0_5px_0_var(--ui)]" style={{ background: "linear-gradient(180deg, #f2d873 0 50%, #e0bc45 50% 100%)" }}>
          <LessonIcon icon={lesson.icon} className="size-14 text-ui" />
        </div>
        <p className="font-display mt-4 text-3xl text-ink">{lesson.title}</p>
        <div className="mt-3 flex justify-center gap-2" aria-label={`${result.stars} of 3 stars`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className="animate-pop" style={{ animationDelay: `${n * 140}ms` }}>
              <StarIcon className="size-11" on={n <= result.stars} />
            </span>
          ))}
        </div>
        <p className="mt-2 text-ink-2">
          {mistakes === 0 ? "No mistakes." : mistakes === 1 ? "1 mistake." : `${mistakes} mistakes.`}
          {result.stars < 3 && " Replay it any time for 3 stars."}
        </p>

        {streak !== null && streak > 0 && (
          <div className="well mx-auto mt-5 flex max-w-xs items-center justify-center gap-2 px-4 py-2.5">
            <FlameIcon className="size-6" />
            <span className="font-display tabular text-xl text-ink">{streak}-day streak</span>
          </div>
        )}

        {gated && isAnonymous ? (
          <div className="mt-7 text-left">
            <p className="font-display text-center text-xl text-ink">Make a free account to keep going</p>
            <p className="mt-1 text-center text-sm text-muted">Your {progress.count} levels and your streak move into it.</p>
            <div className="mt-5">
              <AuthBox />
            </div>
          </div>
        ) : (
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {after ? (
              <Link ref={primary} href={`/learn/${after.id}`} className="btn btn-go">
                Next: {after.title}
              </Link>
            ) : (
              <Link ref={primary} href="/" className="btn btn-go">
                Today&apos;s puzzles
              </Link>
            )}
            <Link href="/learn" className="btn">
              All levels
            </Link>
            <ShareLevel text={shareText(index, lesson.title, result.stars, lesson.id)} />
          </div>
        )}
      </section>
    </div>
  );
}

function Locked() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <section className="panel px-6 pb-6 pt-12 text-center">
        <h1 className="plaque">Locked</h1>
        <p className="text-ink-2">Finish the levels before this one first.</p>
        <Link href="/learn" className="btn btn-go mt-5">
          To the levels
        </Link>
      </section>
    </div>
  );
}

function NeedAccount({ done }: { done: number }) {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <section className="panel px-5 pb-6 pt-12 sm:px-7">
        <h1 className="plaque plaque-go">Save your progress</h1>
        <p className="text-center text-ink-2">
          {done > 0 ? `You've done ${done} levels. ` : ""}Make a free account to unlock the rest. Your progress and streak
          come with you.
        </p>
        <div className="mt-6">
          <AuthBox />
        </div>
        <Link href="/learn" className="mx-auto mt-5 block w-fit text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
          Back to the levels
        </Link>
      </section>
    </div>
  );
}

function ShareLevel({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return;
      }
    } catch {
      // fall through to copy
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // clipboard blocked: nothing to do
    }
  };
  return (
    <button type="button" onClick={share} className="btn">
      {copied ? "Copied" : "Share"}
    </button>
  );
}

/** "Wait, don't go": leaving mid-level loses the steps done so far. */
function QuitDialog({ open, onStay, done, total }: { open: boolean; onStay: () => void; done: number; total: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      stay.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onStay();
      }}
      aria-labelledby="quit-title"
      className="m-auto w-[min(92vw,24rem)] overflow-visible bg-transparent p-0 outline-none backdrop:bg-[rgb(20_21_24/0.72)]"
    >
      {open && (
        <div className="panel px-5 pb-6 pt-11 text-center">
          <h2 id="quit-title" className="plaque">
            Leave the level?
          </h2>
          <p className="text-ink-2">
            You&apos;re {done} of {total} steps in. If you leave now, the level starts over next time.
          </p>
          <div className="mt-6 grid gap-2.5">
            <button ref={stay} type="button" onClick={onStay} className="btn btn-go w-full">
              Keep going
            </button>
            <Link href="/learn" className="btn btn-danger w-full">
              Leave
            </Link>
          </div>
        </div>
      )}
    </dialog>
  );
}
