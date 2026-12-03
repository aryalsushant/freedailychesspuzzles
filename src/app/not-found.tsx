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
          <span className="text-sm text-muted">Error 404</span>
        </div>
        <h1 className="mt-3 font-display text-[2rem] font-bold leading-tight text-ink sm:text-[2.5rem]">
          Page not found
        </h1>
        <p className="mt-4 max-w-md text-[1.05rem] leading-relaxed text-ink-2">
          There&rsquo;s nothing at this address. Check the link, or go back to today&rsquo;s puzzles.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-primary">
            Today&rsquo;s puzzles
          </Link>
          <Link href="/puzzles" className="btn btn-secondary">
            Archive
          </Link>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[22rem]">
        <StaticBoard
          fen="8/8/8/5N2/8/8/8/8 w - - 0 1"
          orientation="white"
          lastMove="e3f5"
          accent="var(--brand)"
          label="A lone knight that has just jumped away from its square"
          className=""
        />
      </div>
    </div>
  );
}
