import type { ReactNode } from "react";
import { Breadcrumbs } from "./breadcrumbs";

/** Where support, feedback and privacy requests go. */
export const CONTACT_EMAIL = "hello@freedailychesspuzzles.com";

/** Shell for long-form pages: breadcrumbs, header, optional contents list, prose on a card. */
export function ContentPage({
  path,
  crumb,
  title,
  dek,
  toc,
  updated,
  children,
}: {
  path: string;
  crumb: string;
  eyebrow?: string;
  title: string;
  dek?: ReactNode;
  toc?: { id: string; label: string }[];
  updated?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: crumb, href: path },
        ]}
      />
      <div className={`mt-10 grid gap-8 ${toc ? "lg:grid-cols-[15rem_minmax(0,46rem)] lg:gap-10" : ""}`}>
        {toc && (
          <nav aria-label="Contents" className="hidden lg:block">
            <div className="panel sticky top-28 px-3 pb-4 pt-9">
              <p className="plaque !text-base">Contents</p>
              <ol className="space-y-2.5">
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`} className="btn btn-sm w-full justify-start px-3 text-[0.8rem]">
                      {t.label}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        )}
        <article className="panel max-w-[46rem] px-5 pb-6 pt-12 sm:px-10">
          <h1 className="plaque !text-xl sm:!text-2xl">{title}</h1>
          {(dek || updated) && (
            <div className="mb-2 text-center">
              {dek && <div className="text-[1.05rem] leading-relaxed text-ink-2 text-pretty">{dek}</div>}
              {updated && <p className="chip mt-3">Updated {updated}</p>}
            </div>
          )}
          <div className="prose-paper text-[1.05rem] [&_h2]:scroll-mt-28 [&>h2:first-child]:!mt-3">{children}</div>
        </article>
      </div>
    </div>
  );
}
