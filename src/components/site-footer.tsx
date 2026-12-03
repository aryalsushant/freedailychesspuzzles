import Link from "next/link";
import { LogoMark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-6" />
            <span className="font-display text-lg">free daily chess puzzles</span>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            Six new chess puzzles every day at 00:00 UTC. Free, forever, no puzzle limits.
          </p>
        </div>
        <FooterCol
          title="Play"
          links={[
            ["/", "Today's puzzles"],
            ["/puzzles", "Puzzle archive"],
            ["/leaderboard", "Leaderboard"],
          ]}
        />
        <FooterCol
          title="Learn"
          links={[
            ["/how-to-play", "How to play"],
            ["/themes", "Puzzle themes"],
            ["/faq", "FAQ"],
          ]}
        />
        <FooterCol
          title="About"
          links={[
            ["/about", "About"],
            ["/privacy", "Privacy"],
            ["/terms", "Terms"],
          ]}
        />
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted sm:px-6">
          Puzzles from the{" "}
          <a className="underline underline-offset-2 hover:text-ink" href="https://database.lichess.org/#puzzles" rel="noopener">
            Lichess open database
          </a>{" "}
          (CC0). Piece set by Colin M.L. Burnett (BSD).
        </p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{title}</h2>
      <ul className="mt-3 space-y-2">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="text-sm text-ink-2 hover:text-ink">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
