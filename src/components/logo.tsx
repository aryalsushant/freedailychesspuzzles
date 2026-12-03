export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="7" fill="var(--ink)" />
      <rect x="6" y="6" width="10" height="10" rx="1.5" fill="var(--paper)" />
      <rect x="16" y="16" width="10" height="10" rx="1.5" fill="var(--paper)" />
      <rect x="16" y="6" width="10" height="10" rx="1.5" fill="var(--sq-dark)" />
      <rect x="6" y="16" width="10" height="10" rx="1.5" fill="var(--sq-dark)" />
      <circle cx="21" cy="11" r="2.4" fill="var(--paper)" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="font-display text-[1.05rem] leading-none tracking-[-0.01em] text-ink sm:text-[1.15rem]">
      free daily <em className="font-medium italic">chess</em> puzzles
    </span>
  );
}
