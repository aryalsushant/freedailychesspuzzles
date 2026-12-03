"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { StreakFlame } from "./social/streak-flame";

export function AccountButton() {
  const { ready, user, isAnonymous, profile } = useAuth();

  if (!ready || (user && !profile && !isAnonymous)) {
    return <span aria-hidden="true" className="block h-10 w-[5.25rem] animate-pulse rounded-full bg-paper-2" />;
  }

  return (
    <div className="flex items-center gap-2">
      {profile && <StreakFlame n={profile.streak} variant="chip" />}
      {isAnonymous ? (
        <Link
          href="/account"
          className="inline-flex h-10 items-center rounded-full border-2 border-edge bg-card px-4 text-sm font-bold text-ink transition-transform hover:-translate-y-px"
        >
          Sign in
        </Link>
      ) : (
        <AccountMenu username={profile?.username ?? null} />
      )}
    </div>
  );
}

function AccountMenu({ username }: { username: string | null }) {
  const { signOut } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        root.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onMenuKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const initial = (username ?? "?").slice(0, 1).toUpperCase();
  const item =
    "block w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-ink-2 outline-none transition-colors hover:bg-paper-2 hover:text-ink focus-visible:bg-paper-2 focus-visible:text-ink";

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 max-w-[11rem] items-center gap-2 rounded-full border-2 border-edge bg-card pl-1 pr-2.5 text-sm font-bold text-ink transition-transform hover:-translate-y-px"
      >
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-edge bg-sun font-display text-[0.8rem] font-black text-[#14152b]"
        >
          {initial}
        </span>
        <span className="hidden truncate sm:inline">{username ?? "Set username"}</span>
        <span className="sr-only sm:hidden">{username ?? "Account"}</span>
        <svg viewBox="0 0 12 12" className="size-3 shrink-0 text-muted" aria-hidden="true">
          <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Account"
          onKeyDown={onMenuKey}
          className="card absolute right-0 top-[calc(100%+8px)] z-40 w-56 animate-rise overflow-hidden p-1.5"
        >
          <div className="mb-1 rounded-xl bg-paper-2 px-3 py-2">
            <p className="truncate font-display font-extrabold text-ink">{username ?? "No username yet"}</p>
            {!username && <p className="text-xs text-muted">Pick one to join the leaderboard</p>}
          </div>
          <div className="space-y-0.5">
            <Link role="menuitem" href="/account" className={item} onClick={() => setOpen(false)}>
              {username ? "Profile" : "Set username"}
            </Link>
            <Link role="menuitem" href="/stats" className={item} onClick={() => setOpen(false)}>
              Stats
            </Link>
            <Link role="menuitem" href="/leaderboard" className={item} onClick={() => setOpen(false)}>
              Leaderboard
            </Link>
            <button
              role="menuitem"
              type="button"
              className={`${item} text-bad hover:text-bad focus-visible:text-bad`}
              onClick={async () => {
                setOpen(false);
                await signOut();
                router.refresh();
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
