"use client";
import { useEffect, useRef, useState } from "react";
import { AuthBox } from "@/app/account/account-view";
import { useAuth } from "@/lib/auth";
import { formatClock } from "@/lib/date";
import { FlameIcon } from "@/components/social/streak-flame";

const seenKey = (day: string) => `fdcp:signup-popup:${day}`;

/**
 * Shown once per day to a guest who finishes the daily set: the account form in a
 * modal, with what an account adds. Closing it (X, Not now, Esc) is remembered for the day.
 */
export function SignupPopup({
  day,
  solved,
  totalMs,
  rank,
}: {
  day: string;
  solved: number;
  totalMs: number;
  /** Today's rank; guests are on the daily board as Anonymous. */
  rank: number | null;
}) {
  const { ready, user, isAnonymous } = useAuth();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready || !user || !isAnonymous) return;
    try {
      if (localStorage.getItem(seenKey(day))) return;
    } catch {
      return;
    }
    // let the results land first
    const t = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(t);
  }, [ready, user, isAnonymous, day]);

  // signing in or creating a password account ends the guest session: nothing left to ask
  useEffect(() => {
    if (open && !isAnonymous) close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAnonymous, open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  function close() {
    try {
      localStorage.setItem(seenKey(day), "1");
    } catch {
      // private mode: it may show again on reload, which is fine
    }
    setOpen(false);
  }

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (
          e.target === ref.current ||
          (e.target as HTMLElement).dataset.backdrop
        )
          close();
      }}
      aria-labelledby="signup-title"
      className="m-0 h-full max-h-none w-full max-w-none overflow-y-auto bg-transparent p-0 outline-none backdrop:bg-[rgb(20_21_24/0.72)]"
    >
      {open && (
        <div
          data-backdrop="1"
          className="flex min-h-full items-center justify-center px-4 py-10"
        >
          <div className="relative w-full max-w-md">
            <div className="panel px-5 pb-6 pt-10 sm:px-7">
              <h2 id="signup-title" className="plaque plaque-go">
                {rank ? `#${rank} today` : "Keep your streak"}
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="ibtn ibtn-sm absolute -right-3 -top-3.5 z-10 !bg-[linear-gradient(180deg,#e4574f_0_50%,#cc3f38_50%_100%)] text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
                </svg>
              </button>

              <p className="text-center text-ink-2">
                You finished today&apos;s set:{" "}
                <strong className="text-ink">{solved}/6</strong> in{" "}
                <strong className="tabular text-ink">
                  {formatClock(totalMs)}
                </strong>
                .
              </p>
              {rank ? (
                <p className="mt-1 text-center text-ink-2">
                  You&apos;re on the leaderboard as Anonymous. Sign up to claim your spot with a username.
                </p>
              ) : null}

              <ul className="mt-4 space-y-2">
                <Perk
                  icon={<FlameIcon className="size-5" />}
                  title="Streak on every device"
                >
                  Phone, laptop, wherever you play.
                </Perk>
                <Perk icon={<Trophy />} title="Your name on the board">
                  Today&apos;s rank, plus weekly and all-time.
                </Perk>
                <Perk icon={<Bars />} title="Your stats">
                  Best times and your full history.
                </Perk>
              </ul>

              <div className="mt-6">
                <AuthBox />
              </div>

              <button
                type="button"
                onClick={close}
                className="mx-auto mt-5 block text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

function Perk({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="well flex items-center gap-3 px-3 py-2">
      <span className="grid size-9 shrink-0 place-items-center rounded-full border-[2.5px] border-ui bg-card text-ui shadow-[0_2px_0_var(--ui)]">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="font-display block text-base leading-tight text-ink">
          {title}
        </span>
        <span className="block text-xs text-muted">{children}</span>
      </span>
    </li>
  );
}

function Trophy() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        d="M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8.5 21h7M9.5 18h5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 4h10v5a5 5 0 0 1-10 0V4Z"
        fill="var(--sun)"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Bars() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <rect
        x="4"
        y="12"
        width="4"
        height="8"
        rx="1"
        fill="var(--good)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect
        x="10"
        y="7"
        width="4"
        height="13"
        rx="1"
        fill="var(--warn)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect
        x="16"
        y="4"
        width="4"
        height="16"
        rx="1"
        fill="var(--link)"
        stroke="currentColor"
        strokeWidth={2}
      />
    </svg>
  );
}
