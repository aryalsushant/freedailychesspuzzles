/** Brand mark: a chunky outlined tile with a knight's L-move stamped in. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="2" y="4" width="34" height="34" rx="9" fill="var(--edge)" />
      <rect x="2" y="2" width="34" height="34" rx="9" fill="var(--brand)" stroke="var(--edge)" strokeWidth="2.5" />
      <rect x="9" y="9" width="9" height="9" rx="2" fill="#fff" />
      <rect x="20" y="20" width="9" height="9" rx="2" fill="#fff" />
      <rect x="20" y="9" width="9" height="9" rx="2" fill="var(--edge)" opacity="0.9" />
      <rect x="9" y="20" width="9" height="9" rx="2" fill="var(--edge)" opacity="0.9" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="font-display text-[1.15rem] font-extrabold leading-none tracking-[-0.03em] text-ink sm:text-[1.3rem]">
      freedaily<span className="text-brand">chess</span>puzzles
    </span>
  );
}
