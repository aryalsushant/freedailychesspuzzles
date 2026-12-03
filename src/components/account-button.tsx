"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { StreakFlame } from "./social/streak-flame";

export function AccountButton() {
  const { ready, user, isAnonymous, profile } = useAuth();

  if (!ready || (user && !profile && !isAnonymous)) {
    return <span aria-hidden="true" className="block h-8 w-[4.75rem] animate-pulse rounded-lg bg-paper-2" />;
  }

  return (
    <div className="flex items-center gap-1.5">
      {profile && <StreakFlame n={profile.streak} variant="chip" />}
      {isAnonymous ? (
        <Link
          href="/account"
          className="inline-flex h-8 items-center rounded-lg border border-line-2 px-3 text-sm font-medium text-ink transition-colors hover:bg-paper-2"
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
    "block w-full px-3.5 py-2 text-left text-sm text-ink-2 outline-none transition-colors hover:bg-paper-2 hover:text-ink focus-visible:bg-paper-2 focus-visible:text-ink";

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-8 max-w-[10rem] items-center gap-2 rounded-lg border border-line-2 pl-1 pr-2 text-sm font-medium text-ink transition-colors hover:bg-paper-2"
      >
        <span
          aria-hidden="true"
          className="grid size-6 shrink-0 place-items-center rounded-md bg-ink font-display text-[0.8rem] text-paper"
        >
          {initial}
        </span>
        <span className="hidden truncate sm:inline">{username ?? "Set username"}</span>
        <span className="sr-only sm:hidden">{username ?? "Account"}</span>
        <svg viewBox="0 0 12 12" className="size-3 shrink-0 text-muted" aria-hidden="true">
          <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Account"
          onKeyDown={onMenuKey}
          className="absolute right-0 top-[calc(100%+6px)] z-40 w-52 animate-fade overflow-hidden rounded-xl border border-line bg-card py-1.5 shadow-card"
        >
          <div className="border-b border-line px-3.5 pb-2 pt-1">
            <p className="truncate text-sm font-semibold text-ink">{username ?? "No username yet"}</p>
            {!username && <p className="text-xs text-muted">Pick one to join the leaderboard</p>}
          </div>
          <div className="pt-1">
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
              className={`${item} border-t border-line`}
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
