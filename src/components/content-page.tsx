import type { ReactNode } from "react";
import { Breadcrumbs } from "./breadcrumbs";
import { PageHeader } from "./archive/page-header";

/** Where support, feedback and privacy requests go. */
export const CONTACT_EMAIL = "hello@freedailychesspuzzles.com";

/** Shell for long-form pages: breadcrumbs, header, optional contents list, prose on a card. */
export function ContentPage({
  path,
  crumb,
  eyebrow,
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: crumb, href: path },
        ]}
      />
      <div className="mt-6">
        <PageHeader eyebrow={eyebrow} title={title}>
          {dek}
        </PageHeader>
        {updated && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-paper-2 px-3 py-1 text-sm font-semibold text-ink-2">
            Last updated {updated}
          </p>
        )}
      </div>

      <div className={`mt-10 grid gap-8 ${toc ? "lg:grid-cols-[14rem_minmax(0,46rem)] lg:gap-10" : ""}`}>
        {toc && (
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="card sticky top-24 p-3">
              <p className="label px-2 pb-1 pt-1">On this page</p>
              <ol className="space-y-0.5 text-sm">
                {toc.map((t) => (
                  <li key={t.id}>
                    <a
                      href={`#${t.id}`}
                      className="block rounded-md px-2.5 py-1.5 font-semibold text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
                    >
                      {t.label}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        )}
        <div className="card prose-paper max-w-[46rem] px-5 py-3 text-[1.05rem] sm:px-10 sm:py-6 [&_h2]:scroll-mt-24 [&>h2:first-child]:!mt-3">
          {children}
        </div>
      </div>
    </div>
  );
}
