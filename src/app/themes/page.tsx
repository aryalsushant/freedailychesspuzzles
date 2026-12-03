import type { Metadata } from "next";
import Link from "next/link";
import { THEME_HUBS, type ThemeHub } from "@/lib/theme-hubs";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd, itemListJsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/archive/page-header";

export const metadata: Metadata = {
  title: "Chess Puzzles by Theme",
  description:
    "Chess puzzles sorted by tactic: mate in 1, mate in 2, forks, pins, skewers, sacrifices, zugzwang and endgames, from real games.",
  alternates: { canonical: "/themes" },
};

const GROUPS: { name: ThemeHub["group"]; dek: string; color: string }[] = [
  { name: "Checkmates", dek: "Mating patterns.", color: "var(--lvl-5)" },
  { name: "Tactics", dek: "Short combinations that win material.", color: "var(--lvl-4)" },
  { name: "Endgames", dek: "Positions with few pieces left.", color: "var(--lvl-2)" },
  { name: "By level", dek: "Start here if you're new.", color: "var(--lvl-1)" },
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
            Every puzzle is tagged with its tactic. Pick one to read how it works and play it in old sets.
          </p>
        </PageHeader>
      </div>

      <div className="mt-12 space-y-10">
        {GROUPS.map((g) => {
          const hubs = THEME_HUBS.filter((h) => h.group === g.name);
          return (
            <section key={g.name} aria-labelledby={`g-${g.name}`} className="panel px-4 pb-5 pt-10 sm:px-6">
              <h2 id={`g-${g.name}`} className="plaque">
                {g.name}
              </h2>
              <p className="-mt-1 mb-4 text-center text-sm text-muted">{g.dek}</p>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {hubs.map((h) => (
                  <li key={h.slug}>
                    <Link
                      href={`/themes/${h.slug}`}
                      className="well group flex h-full items-center justify-between gap-3 px-4 py-3 hover:brightness-[1.03]"
                    >
                      <span>
                        <span className="block font-display text-lg leading-tight text-ink">
                          {h.name}
                        </span>
                        <span className="mt-1 block text-sm leading-snug text-muted">{h.summary}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-display grid size-9 shrink-0 place-items-center rounded-full border-[2.5px] border-ui text-ui shadow-[inset_0_2px_0_rgb(255_255_255/0.45),0_2px_0_var(--ui)] transition-transform group-hover:translate-x-0.5"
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
