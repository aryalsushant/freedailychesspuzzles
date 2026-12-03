import Link from "next/link";
import { displayThemes, hubForTheme, themeLabel } from "@/lib/theme-hubs";

/** Motif tags; those with a hub page link to it. */
export function ThemeChips({ themes, max = 5 }: { themes: string[]; max?: number }) {
  const shown = displayThemes(themes).slice(0, max);
  if (!shown.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Themes">
      {shown.map((t) => {
        const hub = hubForTheme(t);
        return (
          <li key={t}>
            {hub ? (
              <Link
                href={`/themes/${hub.slug}`}
                className="chip transition-transform hover:-translate-y-px hover:bg-paper-2"
              >
                {themeLabel(t)}
              </Link>
            ) : (
              <span className="chip border-line-2 bg-paper-2 text-ink-2">{themeLabel(t)}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
