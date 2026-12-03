import Link from "next/link";
import { JsonLd, breadcrumbJsonLd, type Crumb } from "./json-ld";

/** Visible trail plus BreadcrumbList data. The last item is the current page. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm font-semibold text-muted">
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          {items.map((c, i) =>
            i === items.length - 1 ? (
              <li key={c.href}>
                <span aria-current="page" className="text-ink">
                  {c.name}
                </span>
              </li>
            ) : (
              <li key={c.href} className="flex items-center gap-1.5">
                <Link href={c.href} className="text-ink-2 underline-offset-4 hover:text-accent hover:underline">
                  {c.name}
                </Link>
                <span aria-hidden="true" className="text-line-2">
                  /
                </span>
              </li>
            ),
          )}
        </ol>
      </nav>
      <JsonLd data={breadcrumbJsonLd(items)} />
    </>
  );
}
