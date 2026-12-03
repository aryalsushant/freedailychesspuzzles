import type { ReactNode } from "react";

/** Eyebrow, display headline and dek used by archive and content pages. */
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
      {eyebrow && (
        <p className="tabular text-xs font-semibold uppercase tracking-[0.14em] text-accent">{eyebrow}</p>
      )}
      <h1 className="mt-3 font-display text-[2.1rem] leading-[1.08] tracking-[-0.02em] text-ink text-balance sm:text-5xl">
        {title}
      </h1>
      {children && <div className="mt-4 text-lg leading-relaxed text-ink-2 text-pretty">{children}</div>}
    </header>
  );
}
