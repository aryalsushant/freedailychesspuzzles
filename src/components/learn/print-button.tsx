"use client";

/** Opens the browser's print dialog; hidden when printing. */
export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-sm print:hidden">
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinejoin="round" aria-hidden="true">
        <path d="M7 9V3.5h10V9M7 17H4.5V9.5h15V17H17" />
        <rect x="7" y="14" width="10" height="6.5" />
      </svg>
      {label}
    </button>
  );
}
