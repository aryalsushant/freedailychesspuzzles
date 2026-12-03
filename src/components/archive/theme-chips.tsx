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
        const cls = "inline-block rounded-full border px-2.5 py-0.5 text-xs leading-5";
        return (
          <li key={t}>
            {hub ? (
              <Link
                href={`/themes/${hub.slug}`}
                className={`${cls} border-line-2 text-ink-2 transition-colors hover:border-ink-2 hover:text-ink`}
              >
                {themeLabel(t)}
              </Link>
            ) : (
              <span className={`${cls} border-line text-muted`}>{themeLabel(t)}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
