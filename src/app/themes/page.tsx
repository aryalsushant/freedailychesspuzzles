import type { Metadata } from "next";
import Link from "next/link";
import { THEME_HUBS, type ThemeHub } from "@/lib/theme-hubs";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd, itemListJsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/archive/page-header";

export const metadata: Metadata = {
  title: "Chess Puzzles by Theme",
  description:
    "Practise chess tactics by theme: mate in 1, mate in 2, forks, pins, skewers, sacrifices, zugzwang and endgames. Free puzzles from real games, with explanations of each motif.",
  alternates: { canonical: "/themes" },
};

const GROUPS: { name: ThemeHub["group"]; dek: string; color: string }[] = [
  { name: "Checkmates", dek: "Patterns that end the game on the spot.", color: "var(--lvl-5)" },
  { name: "Tactics", dek: "The short combinations that win material.", color: "var(--lvl-4)" },
  { name: "Endgames", dek: "Technique when the board empties out.", color: "var(--lvl-2)" },
  { name: "By level", dek: "A gentle place to start.", color: "var(--lvl-1)" },
];

export default function ThemesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Themes", href: "/themes" },
        ]}
      />
      <JsonLd
        data={itemListJsonLd(
          "Chess puzzle themes",
          THEME_HUBS.map((h) => ({ name: h.name, href: `/themes/${h.slug}` })),
        )}
      />
      <div className="mt-6">
        <PageHeader eyebrow="Learn" title="Chess puzzles by theme">
          <p>
            Every daily puzzle is tagged with the ideas behind it. Pick a motif to read how it works, then
            practise it on real positions from past sets.
          </p>
        </PageHeader>
      </div>

      <div className="mt-12 space-y-12">
        {GROUPS.map((g) => {
          const hubs = THEME_HUBS.filter((h) => h.group === g.name);
          return (
            <section key={g.name} aria-labelledby={`g-${g.name}`} className="grid gap-5 md:grid-cols-[14rem_1fr] md:gap-8">
              <div>
                <span
                  aria-hidden="true"
                  className="mb-3 block h-2.5 w-12 rounded-full border-2 border-edge"
                  style={{ background: g.color }}
                />
                <h2 id={`g-${g.name}`} className="font-display text-3xl font-black leading-none tracking-tight text-ink">
                  {g.name}
                </h2>
                <p className="mt-2 text-sm text-muted">{g.dek}</p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                {hubs.map((h) => (
                  <li key={h.slug}>
                    <Link
                      href={`/themes/${h.slug}`}
                      className="card group flex h-full items-start justify-between gap-4 p-4 transition-transform hover:-translate-y-0.5"
                    >
                      <span>
                        <span className="block font-display text-lg font-extrabold leading-tight text-ink group-hover:text-accent">
                          {h.name}
                        </span>
                        <span className="mt-1 block text-sm leading-snug text-muted">{h.summary}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-edge text-sm font-bold text-[#14152b] transition-transform group-hover:translate-x-0.5"
                        style={{ background: g.color }}
                      >
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
