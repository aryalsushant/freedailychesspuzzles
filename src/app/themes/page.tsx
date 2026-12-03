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

const GROUPS: { name: ThemeHub["group"]; dek: string }[] = [
  { name: "Checkmates", dek: "Patterns that end the game on the spot." },
  { name: "Tactics", dek: "The short combinations that win material." },
  { name: "Endgames", dek: "Technique when the board empties out." },
  { name: "By level", dek: "A gentle place to start." },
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

      <div className="mt-14 space-y-14">
        {GROUPS.map((g) => {
          const hubs = THEME_HUBS.filter((h) => h.group === g.name);
          return (
            <section key={g.name} aria-labelledby={`g-${g.name}`} className="grid gap-6 md:grid-cols-[14rem_1fr]">
              <div>
                <h2 id={`g-${g.name}`} className="font-display text-2xl text-ink">
                  {g.name}
                </h2>
                <p className="mt-1 text-sm text-muted">{g.dek}</p>
              </div>
              <ul className="grid border-t border-line sm:grid-cols-2 sm:gap-x-8">
                {hubs.map((h) => (
                  <li key={h.slug} className="border-b border-line">
                    <Link href={`/themes/${h.slug}`} className="group flex items-baseline justify-between gap-4 py-3.5">
                      <span>
                        <span className="block font-medium text-ink group-hover:underline group-hover:underline-offset-4">
                          {h.name}
                        </span>
                        <span className="mt-0.5 block text-sm text-muted">{h.summary}</span>
                      </span>
                      <span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-0.5">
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
