import type { ReactNode } from "react";

/**
 * Kicker, display headline and dek used by archive and content pages.
 * A string kicker renders as a chip; pass nodes to compose your own row.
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
      {eyebrow && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {typeof eyebrow === "string" ? <span className="chip">{eyebrow}</span> : eyebrow}
        </div>
      )}
      <h1 className="font-display text-[2.3rem] font-black leading-[0.98] tracking-tight text-ink text-balance sm:text-[3.25rem]">
        {title}
      </h1>
      {children && <div className="mt-4 text-[1.05rem] leading-relaxed text-ink-2 text-pretty sm:text-lg">{children}</div>}
    </header>
  );
}
