import type { Metadata } from "next";
import Link from "next/link";
import { StaticBoard } from "@/components/static-board";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-20 md:grid-cols-[1fr_22rem] md:gap-14">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip tabular bg-sun font-mono font-bold text-[#14152b]">404</span>
          <span className="text-sm font-semibold text-muted">Page not found</span>
        </div>
        <h1 className="mt-3 font-display text-[2.6rem] font-black leading-[0.95] tracking-tight text-ink text-balance sm:text-[3.6rem]">
          This square is empty.
        </h1>
        <p className="mt-4 max-w-md text-[1.05rem] leading-relaxed text-ink-2">
          The page you were after has hopped away, like a knight: two squares up and one across. It might never have
          existed, or the link has a typo.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-primary">
            Play today&rsquo;s puzzles
          </Link>
          <Link href="/puzzles" className="btn btn-secondary">
            Browse the archive
          </Link>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[22rem] -rotate-2">
        <StaticBoard
          fen="8/8/8/5N2/8/8/8/8 w - - 0 1"
          orientation="white"
          lastMove="e3f5"
          accent="var(--brand)"
          label="A lone knight that has just jumped away from its square"
          className="shadow-board"
        />
      </div>
    </div>
  );
}
