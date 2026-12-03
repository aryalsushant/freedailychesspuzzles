"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Today" },
  { href: "/puzzles", label: "Archive" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/how-to-play", label: "How to play" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="ml-4 hidden items-center gap-1 md:flex">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-2.5 py-1.5 text-sm transition-colors ${
              active ? "text-ink" : "text-muted hover:text-ink"
            }`}
          >
            <span className={active ? "border-b-2 border-accent pb-0.5" : ""}>{l.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav() {
  return null;
}
