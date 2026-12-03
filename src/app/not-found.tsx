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
        <span className="chip font-display text-sm font-normal">404</span>
        <h1 className="mt-3 font-display text-[2.4rem] leading-tight text-ink sm:text-[3rem]">Wrong square</h1>
        <p className="mt-3 max-w-md text-[1.05rem] leading-relaxed text-ink-2">There&rsquo;s no page at this address.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-go">
            Today&rsquo;s puzzles
          </Link>
          <Link href="/puzzles" className="btn">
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
