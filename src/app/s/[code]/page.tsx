import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatClock, formatLongDate } from "@/lib/date";
import { dayOfSet, decodeResult, solvedCount } from "@/lib/share-code";
import { SITE, SLOTS } from "@/lib/site";

type Params = { code: string };

// A sample so the route builds; every other code renders on request.
export function generateStaticParams(): Params[] {
  return [{ code: "1-cccccc-120" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const r = decodeResult((await params).code);
  if (!r) return { title: "Result not found", robots: { index: false } };
  const solved = solvedCount(r);
  const title = `Daily Chess Puzzles #${r.number}: ${solved}/6 in ${formatClock(r.seconds * 1000)}`;
  const description = `Someone solved ${solved} of 6 daily chess puzzles in ${formatClock(r.seconds * 1000)}. Six free puzzles every day, beginner to master. Can you beat it?`;
  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedResultPage({ params }: { params: Promise<Params> }) {
  const r = decodeResult((await params).code);
  if (!r) notFound();
  const day = dayOfSet(r.number);
  const solved = solvedCount(r);
  const flawless = r.outcomes.every((o) => o === "clean");

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip bg-sun text-[#14152b]">No. {r.number}</span>
          <span className="text-sm font-semibold text-muted">{formatLongDate(day)}</span>
        </div>
        <h1 className="mt-4 font-display text-[2.6rem] font-black leading-none tracking-tight text-ink">
          {flawless ? "A flawless run" : `${solved} of 6 solved`}
        </h1>
        <p className="tabular mt-3 font-mono text-3xl font-bold text-ink-2">{formatClock(r.seconds * 1000)}</p>
        {r.streak && <p className="mt-1 text-sm font-semibold text-muted">On a {r.streak}-day streak</p>}

        <ol className="mt-6 grid grid-cols-6 gap-2" aria-label="Results by puzzle">
          {r.outcomes.map((o, i) => {
            const slot = SLOTS[i];
            const label = { clean: "solved", assisted: "solved with help", failed: "not solved", open: "not played" }[o];
            return (
              <li
                key={i}
                aria-label={`${slot.label}: ${label}`}
                className={`relative grid aspect-square place-items-center rounded-xl border-2 border-edge font-display text-lg font-extrabold shadow-[0_3px_0_var(--edge)] ${
                  o === "failed" ? "hatch" : ""
                } ${i === 5 && o !== "failed" && o !== "open" ? "text-on-lvl-6" : "text-[#14152b]"}`}
                style={{ backgroundColor: o === "failed" || o === "open" ? "var(--paper-2)" : slot.color }}
              >
                {i + 1}
                {o === "assisted" && (
                  <span className="absolute -right-1.5 -top-1.5 size-3.5 rounded-full border-2 border-edge bg-warn" />
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/puzzles/${day}`} className="btn btn-primary">
            Play set No. {r.number}
          </Link>
          <Link href="/" className="btn btn-secondary">
            Today&apos;s set
          </Link>
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-muted">
        {SITE.name}: six free chess puzzles every day, from beginner to master. No limits, no paywall.
      </p>
    </div>
  );
}
