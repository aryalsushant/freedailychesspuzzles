interface StreakFlameProps {
  /** Current streak in days. */
  n: number;
  /** "chip" is a bordered pill for headers; "inline" sits in running text or tables. */
  variant?: "chip" | "inline";
  className?: string;
}

export function FlameIcon({ className = "size-3.5", lit = true }: { className?: string; lit?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path
        d="M8.6 1.2c.3 2.1-.6 3.3-1.6 4.4C6 6.7 5 7.8 5 9.6a3 3 0 0 0 .6 1.8c-.9-.3-1.9-1.2-2.1-2.6C2.6 10 2.2 11 2.2 12A5.8 5.8 0 0 0 8 15.4a5.6 5.6 0 0 0 5.8-5.7c0-3.9-2.8-6.6-5.2-8.5Z"
        fill={lit ? "var(--warn)" : "none"}
        stroke={lit ? "none" : "currentColor"}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {lit && (
        <path
          d="M8.3 8.4c.2 1.1-.4 1.6-.9 2.2-.4.4-.7.9-.7 1.6A1.6 1.6 0 0 0 8.3 14a2.1 2.1 0 0 0 2-2.3c0-1.5-.9-2.5-2-3.3Z"
          fill="var(--card)"
          opacity="0.55"
        />
      )}
    </svg>
  );
}

/** Streak counter with a flame. Renders nothing for a zero streak. */
export function StreakFlame({ n, variant = "inline", className = "" }: StreakFlameProps) {
  if (!n || n <= 0) return null;
  const label = `${n}-day streak`;
  if (variant === "chip") {
    return (
      <span
        className={`inline-flex h-8 items-center gap-1 rounded-full border border-line bg-card px-2.5 text-sm font-semibold text-ink tabular ${className}`}
        title={label}
      >
        <FlameIcon className="size-[15px]" />
        <span aria-hidden="true">{n}</span>
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-medium text-ink-2 tabular ${className}`}
      title={label}
    >
      <FlameIcon className="size-3" />
      <span aria-hidden="true">{n}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
