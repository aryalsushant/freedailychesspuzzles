import type { Lesson } from "@/lib/learn/types";

/** The picture on a level button: a piece, or a small glyph for the rules levels. */
export function LessonIcon({ icon, className = "size-9" }: { icon: Lesson["icon"]; className?: string }) {
  if (icon.length === 1) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/pieces/w${icon.toUpperCase()}.svg`} alt="" draggable={false} className={className} />
    );
  }
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {icon === "board" && (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="2" {...common} />
          <path d="M3.5 12h17M12 3.5v17" {...common} />
          <rect x="3.5" y="3.5" width="8.5" height="8.5" fill="currentColor" opacity="0.85" />
          <rect x="12" y="12" width="8.5" height="8.5" fill="currentColor" opacity="0.85" />
        </>
      )}
      {icon === "check" && (
        <>
          <path d="M12 3 4 7v5c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V7l-8-4Z" {...common} />
          <path d="M12 8v5M12 16.5v.01" {...common} strokeWidth={3} />
        </>
      )}
      {icon === "mate" && (
        <>
          <path d="M12 3v4M10 5h4M7 21h10M8 21l1-8h6l1 8M7.5 13h9a3.5 3.5 0 0 0-3.5-4h-2a3.5 3.5 0 0 0-3.5 4Z" {...common} />
          <path d="M4 4l16 16" {...common} stroke="var(--bad)" strokeWidth={3} />
        </>
      )}
      {icon === "castle" && (
        <path d="M5 21h14M6 21V10h12v11M6 10V5h2.5v2h2V5h3v2h2V5H18v5M10 21v-4a2 2 0 0 1 4 0v4" {...common} />
      )}
      {icon === "star" && (
        <path
          d="M12 2.8l2.75 5.6 6.15.9-4.45 4.33 1.05 6.12L12 16.87l-5.5 2.9 1.05-6.13L3.1 9.3l6.15-.9L12 2.8z"
          {...common}
          fill="var(--sun)"
        />
      )}
      {icon === "swords" && (
        <path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 14 2h3v3l-4.5 4.5M5 14l-1.5 1.5M11 19l-6-6M8 16l-4 4M5 21l-2-2" {...common} />
      )}
      {icon === "flag" && <path d="M5 21V4M5 4h11l-2 4 2 4H5" {...common} />}
      {icon === "book" && (
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15ZM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M8 7.5h8M8 11h6" {...common} />
      )}
    </svg>
  );
}

export function StarIcon({ className = "size-4", on = true }: { className?: string; on?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.8l2.75 5.6 6.15.9-4.45 4.33 1.05 6.12L12 16.87l-5.5 2.9 1.05-6.13L3.1 9.3l6.15-.9L12 2.8z"
        fill={on ? "var(--sun)" : "var(--line)"}
        stroke="var(--ui)"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LockIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />
    </svg>
  );
}

export function UserIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="8" r="4" fill="currentColor" />
      <path d="M4 21a8 8 0 0 1 16 0Z" fill="currentColor" />
    </svg>
  );
}
