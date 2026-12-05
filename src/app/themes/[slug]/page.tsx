import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listThemePuzzles } from "@/lib/archive";
import { formatShortDate } from "@/lib/date";
import { THEME_HUBS, hubBySlug, themeForSlug, themeLabel } from "@/lib/theme-hubs";
import { THEME_GUIDES, type ThemeGuide } from "@/lib/theme-guides";
import { levelForTheme } from "@/lib/learn/theme-levels";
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
  return t.slot ? "Beginner chess puzzles" : `${t.name} chess puzzles`;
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
  const level = levelForTheme(t.slug);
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

      {level && (
        <div className="card mt-6 flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed text-ink-2">
            <strong className="text-ink">New to this?</strong> Noob Mode level {level.number}, {level.title}, teaches it step by step on the board.
          </p>
          <Link href={`/learn/${level.id}`} className="btn btn-sm btn-go shrink-0">
            Learn it
          </Link>
        </div>
      )}

      {t.guide && (
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,42rem)_1fr] lg:gap-16">
          <div className="prose-paper text-[1.05rem]">
            {t.guide.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <aside aria-labelledby="look-for" className="panel self-start px-5 pb-5 pt-10">
            <h2 id="look-for" className="plaque">
              Look for
            </h2>
            <ol className="space-y-2.5">
              {t.guide.lookFor.map((item, i) => (
                <li key={i} className="well flex items-center gap-3 px-3 py-2 text-sm leading-snug text-ink-2">
                  <span className="font-display tabular grid size-7 shrink-0 place-items-center rounded-full border-2 border-ui bg-card text-sm text-ui shadow-[0_2px_0_var(--ui)]">
                    {i + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}

      <section aria-labelledby="recent" className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <h2 id="recent" className="font-display text-3xl leading-none text-ink sm:text-4xl">
            Recent {t.slot ? "beginner" : t.name.toLowerCase()} puzzles
          </h2>
          <Link href="/puzzles" className="btn btn-sm shrink-0">
            Archive
          </Link>
        </div>
        <div className="mt-6">
          {puzzles === null ? (
            <p className="card max-w-xl p-5 text-ink-2">
              These didn&rsquo;t load. Each puzzle in the{" "}
              <Link href="/puzzles" className="link">
                archive
              </Link>{" "}
              lists its themes too.
            </p>
          ) : puzzles.length === 0 ? (
            <p className="card max-w-xl p-5 text-ink-2">
              No daily puzzle has had this theme yet.{" "}
              <Link href="/" className="link">
                Play today&rsquo;s set
              </Link>
              .
            </p>
          ) : (
            <>
              <p className="mb-6 max-w-2xl text-sm text-muted">
                Boards show the position after your opponent&rsquo;s move. Open one to play it.
              </p>
              <ThemePuzzleGrid puzzles={puzzles} />
            </>
          )}
        </div>
      </section>

      <nav aria-labelledby="more-themes" className="mt-16">
        <h2 id="more-themes" className="font-display text-2xl text-ink">
          More themes
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {others.map((h) => (
            <li key={h.slug}>
              <Link href={`/themes/${h.slug}`} className="chip hover:bg-paper-2">
                {h.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
