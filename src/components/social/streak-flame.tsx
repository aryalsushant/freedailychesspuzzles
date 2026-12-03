interface StreakFlameProps {
  /** Current streak in days. */
  n: number;
  /** "chip" is an outlined pill for headers; "inline" sits in running text or tables. */
  variant?: "chip" | "inline";
  className?: string;
}

const FLAME =
  "M12 22.25a7.25 7.25 0 0 0 7.25-7.25c0-4.6-3.55-8.65-6.4-11.8a.75.75 0 0 0-1.3.4c-.3 2.05-1.25 3.7-2.6 3.7-.75 0-1.3-.55-1.5-1.4a.75.75 0 0 0-1.25-.35C5.45 7.75 4.75 11.1 4.75 15A7.25 7.25 0 0 0 12 22.25Z";
const CORE = "M12 20.25A3.1 3.1 0 0 1 8.9 17.1c0-2.05 1.6-3.7 3.1-5.15 1.5 1.45 3.1 3.1 3.1 5.15A3.1 3.1 0 0 1 12 20.25Z";

/** Chunky fire glyph: a brand flame with a sun-yellow core. */
export function FlameIcon({ className = "size-3.5", lit = true }: { className?: string; lit?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d={FLAME}
        fill={lit ? "var(--brand)" : "none"}
        stroke={lit ? "var(--edge)" : "currentColor"}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {lit && <path d={CORE} fill="var(--sun)" stroke="var(--edge)" strokeWidth="1.25" strokeLinejoin="round" />}
    </svg>
  );
}

/** The flame on a sun disc, the streak badge used across the site. */
function FlameDisc({ className }: { className: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-paper-2 text-ink ${className}`} aria-hidden="true">
      <FlameIcon className="size-[72%]" />
    </span>
  );
}

/** Streak counter with a flame. Renders nothing for a zero streak. */
export function StreakFlame({ n, variant = "inline", className = "" }: StreakFlameProps) {
  if (!n || n <= 0) return null;
  const label = `${n}-day streak`;
  if (variant === "chip") {
    return (
      <span className={`relative inline-flex h-9 items-center pl-4 ${className}`} title={label}>
        <span
          aria-hidden="true"
          className="absolute left-0 z-10 grid size-9 place-items-center rounded-full border-[2.5px] border-ui bg-card shadow-[0_3px_0_var(--ui)]"
        >
          <FlameIcon className="size-5" />
        </span>
        <span
          aria-hidden="true"
          className="font-display tabular flex h-7 min-w-14 items-center justify-end rounded-r-full border-[2.5px] border-l-0 border-ui bg-[#3d4047] pl-6 pr-3 text-base text-white"
        >
          {n}
        </span>
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1 text-xs text-ink-2 ${className}`} title={label}>
      <FlameDisc className="size-5" />
      <span aria-hidden="true" className="tabular font-bold">
        {n}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
