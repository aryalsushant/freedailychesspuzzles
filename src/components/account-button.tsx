"use client";
import Link from "next/link";

/** Placeholder; the accounts work replaces this with session-aware UI. */
export function AccountButton() {
  return (
    <Link
      href="/account"
      className="rounded-lg border border-line-2 px-3 py-1.5 text-sm text-ink transition-colors hover:bg-paper-2"
    >
      Sign in
    </Link>
  );
}
