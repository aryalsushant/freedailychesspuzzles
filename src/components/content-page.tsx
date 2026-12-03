import type { ReactNode } from "react";
import { Breadcrumbs } from "./breadcrumbs";
import { PageHeader } from "./archive/page-header";

/** Where support, feedback and privacy requests go. */
export const CONTACT_EMAIL = "hello@freedailychesspuzzles.com";

/** Shell for long-form pages: breadcrumbs, header, optional contents list, prose. */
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
        {updated && <p className="mt-4 text-sm text-muted">Last updated {updated}</p>}
      </div>

      <div className={`mt-12 grid gap-12 ${toc ? "lg:grid-cols-[13rem_minmax(0,42rem)]" : ""}`}>
        {toc && (
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-24">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">On this page</p>
              <ol className="mt-3 space-y-2 border-l border-line text-sm">
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`} className="-ml-px block border-l border-transparent pl-3 text-ink-2 hover:border-ink-2 hover:text-ink">
                      {t.label}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        )}
        <div className="prose-paper max-w-2xl text-[1.05rem] [&_h2]:scroll-mt-24">{children}</div>
      </div>
    </div>
  );
}
