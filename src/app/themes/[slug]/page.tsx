import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listThemePuzzles } from "@/lib/archive";
import { formatShortDate } from "@/lib/date";
import { THEME_HUBS, hubBySlug, themeForSlug, themeLabel } from "@/lib/theme-hubs";
import { THEME_GUIDES, type ThemeGuide } from "@/lib/theme-guides";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd, itemListJsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/archive/page-header";
import { ThemePuzzleGrid, themePuzzleHref } from "@/components/archive/theme-puzzle-grid";

type Params = { slug: string };

// Full HTML (and a real 404) for every theme.
export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams(): Params[] {
  return THEME_HUBS.map((h) => ({ slug: h.slug }));
}

interface Resolved {
  slug: string;
  name: string;
  key: string | null;
  slot: number | null;
  summary: string | null;
  guide: ThemeGuide | null;
}

/** Curated hubs get a guide; any other motif tag gets a plain, unindexed list. */
function resolve(slug: string): Resolved | null {
  const hub = hubBySlug(slug);
  if (hub) {
    return {
      slug,
      name: hub.name,
      key: hub.key,
      slot: hub.slot ?? null,
      summary: hub.summary,
      guide: THEME_GUIDES[slug] ?? null,
    };
  }
  const key = themeForSlug(slug);
  if (!key) return null;
  return { slug, name: themeLabel(key), key, slot: null, summary: null, guide: null };
}

function pageTitle(t: Resolved) {
  return t.slot ? "Beginner Chess Puzzles – Free Daily Practice" : `${t.name} Chess Puzzles – Free Practice`;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const t = resolve((await params).slug);
  if (!t) return { title: "Theme not found", robots: { index: false } };
  const description = t.guide
    ? `${t.summary} Learn how the ${t.name.toLowerCase()} motif works and practise it on free puzzles from real games, with solutions.`
    : `Free ${t.name.toLowerCase()} chess puzzles from past daily sets, with solutions.`;
  return {
    title: { absolute: pageTitle(t) },
    description,
    alternates: { canonical: `/themes/${t.slug}` },
    robots: t.guide ? undefined : { index: false, follow: true },
  };
}

export default async function ThemePage({ params }: { params: Promise<Params> }) {
  const t = resolve((await params).slug);
  if (!t) notFound();
  const puzzles = await listThemePuzzles(t.key, t.slot, 24);
  const others = THEME_HUBS.filter((h) => h.slug !== t.slug).slice(0, 40);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Themes", href: "/themes" },
          { name: t.name, href: `/themes/${t.slug}` },
        ]}
      />
      {puzzles && puzzles.length > 0 && (
        <JsonLd
          data={itemListJsonLd(
            `${t.name} chess puzzles`,
            puzzles.map((p) => ({
              name: `${t.name} puzzle, set #${p.number} (${formatShortDate(p.day)})`,
              href: themePuzzleHref(p),
            })),
          )}
        />
      )}

      <div className="mt-6">
        <PageHeader eyebrow="Puzzle theme" title={t.slot ? t.name : `${t.name} chess puzzles`}>
          {t.summary && <p>{t.summary}</p>}
        </PageHeader>
      </div>

      {t.guide && (
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,42rem)_1fr] lg:gap-16">
          <div className="prose-paper text-[1.05rem]">
            {t.guide.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <aside aria-labelledby="look-for" className="card self-start overflow-hidden">
            <h2
              id="look-for"
              className="border-b-2 border-edge bg-sun px-5 py-3 font-display text-xl font-extrabold text-[#14152b]"
            >
              What to look for
            </h2>
            <ol className="space-y-3 p-5">
              {t.guide.lookFor.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm leading-relaxed text-ink-2">
                  <span className="tabular grid size-7 shrink-0 place-items-center rounded-full border-2 border-edge bg-card font-mono text-xs font-bold text-ink">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{item}</span>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}

      <section aria-labelledby="recent" className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <h2 id="recent" className="font-display text-3xl font-black leading-none tracking-tight text-ink sm:text-4xl">
            Recent {t.slot ? "beginner" : t.name.toLowerCase()} puzzles
          </h2>
          <Link href="/puzzles" className="link shrink-0 text-sm">
            Full archive
          </Link>
        </div>
        <div className="mt-6">
          {puzzles === null ? (
            <p className="card max-w-xl p-5 text-ink-2">
              Examples for this theme aren&rsquo;t available right now. Every past set in the{" "}
              <Link href="/puzzles" className="link">
                archive
              </Link>{" "}
              lists its themes under each puzzle, so you can find them there in the meantime.
            </p>
          ) : puzzles.length === 0 ? (
            <p className="card max-w-xl p-5 text-ink-2">
              No past daily puzzle has used this theme yet. Check back soon, or{" "}
              <Link href="/" className="link">
                play today&rsquo;s set
              </Link>
              .
            </p>
          ) : (
            <>
              <p className="mb-6 max-w-2xl text-sm text-muted">
                Each board shows the position after your opponent&rsquo;s move, with that move highlighted. Open a
                puzzle to play it on its daily page and see the solution.
              </p>
              <ThemePuzzleGrid puzzles={puzzles} />
            </>
          )}
        </div>
      </section>

      <nav aria-labelledby="more-themes" className="mt-16">
        <h2 id="more-themes" className="font-display text-xl font-extrabold text-ink">
          More themes
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {others.map((h) => (
            <li key={h.slug}>
              <Link href={`/themes/${h.slug}`} className="chip transition-transform hover:-translate-y-px hover:bg-paper-2">
                {h.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
