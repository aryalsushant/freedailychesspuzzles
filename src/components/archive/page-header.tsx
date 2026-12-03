import type { ReactNode } from "react";

/**
 * Title and intro used by archive and content pages. A string eyebrow is
 * ignored (section labels above titles only repeat the breadcrumbs); pass
 * nodes for a meta row such as a set number and date.
 */
export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="max-w-3xl">
      {eyebrow && typeof eyebrow !== "string" && (
        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-muted">{eyebrow}</div>
      )}
      <h1 className="font-display text-[2.4rem] leading-tight text-ink [text-shadow:0_3px_0_var(--ui-inner)] sm:text-[3rem] text-balance">
        {title}
      </h1>
      {children && <div className="mt-2 text-base leading-relaxed text-ink-2 text-pretty">{children}</div>}
    </header>
  );
}
