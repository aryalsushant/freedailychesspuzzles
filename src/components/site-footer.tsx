import Link from "next/link";
import { SLOTS } from "@/lib/site";
import { LogoMark } from "./logo";

// The footer sits on the board-frame colour in both themes, so its text colours are fixed.
const TEXT = "text-[#eef1f8]";
const SOFT = "text-[#eef1f8]/70";

export function SiteFooter() {
  return (
    <footer className="mt-20 px-3 pb-3 sm:px-6 sm:pb-6">
      <div
        className={`relative mx-auto max-w-6xl overflow-hidden rounded-[28px] border-2 border-edge shadow-board ${TEXT}`}
        style={{ background: "var(--frame)" }}
      >
        <div aria-hidden="true" className="flex h-2">
          {SLOTS.map((s) => (
            <span key={s.slot} className="flex-1" style={{ background: s.color }} />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-x-4 gap-y-10 px-6 py-10 sm:px-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="col-span-3 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Free Daily Chess Puzzles, home">
              <LogoMark className="size-9" />
              <span className="font-display text-[1.2rem] font-extrabold leading-none tracking-[-0.03em]">
                freedaily<span className="text-brand">chess</span>puzzles
              </span>
            </Link>
            <p className={`mt-4 max-w-xs text-sm leading-relaxed ${SOFT}`}>
              Six new chess puzzles every day at 00:00 UTC. Free, forever, no puzzle limits.
            </p>
            <Link href="/" className="btn btn-sm btn-primary mt-5">
              Play today&rsquo;s puzzles
            </Link>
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

        <div className="mx-6 border-t-2 border-white/10 py-5 sm:mx-10">
          <p className={`text-xs leading-relaxed ${SOFT}`}>
            Puzzles from the{" "}
            <a
              className="font-semibold text-[#eef1f8] underline decoration-2 underline-offset-2 hover:decoration-[var(--sun)]"
              href="https://database.lichess.org/#puzzles"
              rel="noopener"
            >
              Lichess open database
            </a>{" "}
            (CC0). Piece set by Colin M.L. Burnett (BSD).
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h2 className="font-display text-base font-extrabold text-sun">{title}</h2>
      <ul className="mt-3 space-y-2">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link
              href={href}
              className={`text-sm font-semibold ${SOFT} underline-offset-4 transition-colors hover:text-[#eef1f8] hover:underline`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
