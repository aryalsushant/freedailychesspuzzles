import { countryFlag, countryName } from "@/lib/countries";
import { formatClock } from "@/lib/date";
import { describePenalties, explainPenalties, penaltyMs, penaltyParts } from "@/lib/scoring";
import { PUZZLES_PER_DAY } from "@/lib/site";
import type { LeaderboardRow, StreakRow } from "@/lib/types";
import { StreakFlame } from "./streak-flame";

interface LeaderboardTableProps {
  rows: LeaderboardRow[];
  /** Show ranks up to this; the viewer's row is pinned below if it falls outside. */
  limit?: number;
  /** Tighter rows and no penalty column, for embedding (e.g. a top-5 on the results screen). */
  compact?: boolean;
  /** Accessible table caption (visually hidden). */
  caption?: string;
  /** Shown when there are no rows. */
  empty?: React.ReactNode;
  className?: string;
}

// Sticky cells need an opaque background; this matches bg-accent/8 over the card.
const PINNED_ME_BG = "!bg-[color-mix(in_srgb,var(--accent)_8%,var(--card))]";

function split<T extends { rank: number; is_me: boolean }>(rows: T[], limit: number) {
  const top = rows.filter((r) => r.rank <= limit).slice(0, limit);
  const me = rows.find((r) => r.is_me);
  const pinned = me && !top.includes(me) ? me : null;
  return { top, pinned };
}

export function LeaderboardTable({
  rows,
  limit = 100,
  compact = false,
  caption = "Daily leaderboard",
  empty,
  className = "",
}: LeaderboardTableProps) {
  if (!rows.length) return <EmptyBoard>{empty ?? "No finishers yet."}</EmptyBoard>;
  const { top, pinned } = split(rows, limit);
  const pad = compact ? "py-2.5" : "py-3.5";

  return (
    <div className={`overflow-clip rounded-xl border border-line bg-card ${className}`}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-[0.7rem] uppercase tracking-[0.12em] text-muted">
            <th scope="col" className="w-12 py-2.5 pl-4 pr-1 font-medium sm:w-14 sm:pl-5">
              #
            </th>
            <th scope="col" className="px-2 py-2.5 font-medium">
              Player
            </th>
            <th scope="col" className="px-2 py-2.5 text-right font-medium">
              Solved
            </th>
            {!compact && (
              <th scope="col" className="hidden px-2 py-2.5 text-right font-medium sm:table-cell">
                Penalties
              </th>
            )}
            <th scope="col" className="py-2.5 pl-2 pr-4 text-right font-medium sm:pr-5">
              Time
            </th>
          </tr>
        </thead>
        <tbody>
          {top.map((r) => (
            <DailyRow key={`${r.rank}-${r.username}`} row={r} compact={compact} pad={pad} />
          ))}
        </tbody>
        {pinned && (
          <tfoot>
            <tr aria-hidden="true">
              <td colSpan={compact ? 4 : 5} className="border-t border-dashed border-line-2 p-0" />
            </tr>
            <DailyRow row={pinned} compact={compact} pad={pad} sticky />
          </tfoot>
        )}
      </table>
    </div>
  );
}

function DailyRow({
  row,
  compact,
  pad,
  sticky,
}: {
  row: LeaderboardRow;
  compact: boolean;
  pad: string;
  sticky?: boolean;
}) {
  const parts = penaltyParts(row);
  const pen = penaltyMs(parts);
  const desc = describePenalties(parts);
  const me = row.is_me;
  const cell = `${pad} ${sticky ? "sticky bottom-0 bg-card" : ""} ${me && sticky ? PINNED_ME_BG : ""}`;

  return (
    <tr
      aria-current={me ? "true" : undefined}
      className={`border-b border-line last:border-b-0 ${me ? "bg-accent/8" : "transition-colors hover:bg-paper-2/50"}`}
    >
      <td
        className={`${cell} pl-4 pr-1 align-middle sm:pl-5 ${me ? "shadow-[inset_3px_0_0_var(--accent)]" : ""}`}
      >
        <Rank n={row.rank} />
      </td>
      <td className={`${cell} min-w-0 px-2`}>
        <Player username={row.username} country={row.country} streak={row.streak} me={me} />
        {!compact && desc && (
          <p className="mt-0.5 text-xs text-muted sm:hidden" title={explainPenalties(parts)}>
            {desc}
          </p>
        )}
      </td>
      <td
        className={`${cell} px-2 text-right tabular ${row.solved === PUZZLES_PER_DAY ? "text-ink" : "text-muted"}`}
      >
        {row.solved}/{PUZZLES_PER_DAY}
      </td>
      {!compact && (
        <td
          className={`${cell} hidden px-2 text-right sm:table-cell`}
          title={explainPenalties(parts)}
        >
          {pen ? (
            <span className="block leading-tight">
              <span className="tabular text-ink-2">+{formatClock(pen)}</span>
              <span className="block text-xs text-muted">{desc}</span>
            </span>
          ) : (
            <span className="text-xs text-muted">Clean</span>
          )}
        </td>
      )}
      <td
        className={`${cell} pl-2 pr-4 text-right font-semibold text-ink tabular sm:pr-5`}
      >
        {formatClock(row.total_ms)}
      </td>
    </tr>
  );
}

function Rank({ n }: { n: number }) {
  if (n <= 3) {
    return (
      <span
        className={`font-display text-lg leading-none tabular ${n === 1 ? "text-accent" : "text-ink"}`}
        aria-label={`Rank ${n}`}
      >
        {n}
      </span>
    );
  }
  return (
    <span className="text-muted tabular" aria-label={`Rank ${n}`}>
      {n}
    </span>
  );
}

function Player({
  username,
  country,
  streak,
  me,
}: {
  username: string;
  country: string | null;
  streak?: number;
  me: boolean;
}) {
  const flag = countryFlag(country);
  return (
    <span className="flex min-w-0 items-center gap-2">
      {flag ? (
        <span role="img" aria-label={countryName(country)} title={countryName(country)} className="shrink-0 text-base leading-none">
          {flag}
        </span>
      ) : (
        <span aria-hidden="true" className="inline-block w-[1.15rem] shrink-0" />
      )}
      <span className="truncate font-medium text-ink">{username}</span>
      {me && (
        <span className="shrink-0 rounded-full bg-accent px-1.5 py-px text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-accent-ink">
          You
        </span>
      )}
      {streak ? <StreakFlame n={streak} className="shrink-0" /> : null}
    </span>
  );
}

function EmptyBoard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line-2 px-6 py-12 text-center text-sm leading-relaxed text-muted">
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

interface StreakTableProps {
  rows: StreakRow[];
  limit?: number;
  caption?: string;
  empty?: React.ReactNode;
  className?: string;
}

export function StreakTable({ rows, limit = 100, caption = "Streak leaderboard", empty, className = "" }: StreakTableProps) {
  if (!rows.length) return <EmptyBoard>{empty ?? "No streaks yet."}</EmptyBoard>;
  const { top, pinned } = split(rows, limit);

  const row = (r: StreakRow, sticky = false) => {
    const tint = r.is_me && sticky ? PINNED_ME_BG : "";
    const cell = `py-3.5 ${sticky ? "sticky bottom-0 bg-card" : ""} ${tint}`;
    return (
      <tr
        key={`${r.rank}-${r.username}`}
        aria-current={r.is_me ? "true" : undefined}
        className={`border-b border-line last:border-b-0 ${r.is_me ? "bg-accent/8" : "transition-colors hover:bg-paper-2/50"}`}
      >
        <td className={`${cell} pl-4 pr-1 sm:pl-5 ${r.is_me ? "shadow-[inset_3px_0_0_var(--accent)]" : ""}`}>
          <Rank n={r.rank} />
        </td>
        <td className={`${cell} min-w-0 px-2`}>
          <Player username={r.username} country={r.country} me={r.is_me} />
        </td>
        <td className={`${cell} px-2 text-right`}>
          <span className="inline-flex items-center justify-end gap-1 font-semibold text-ink tabular">
            {r.streak > 0 ? <StreakFlame n={r.streak} className="!text-sm !font-semibold !text-ink" /> : "0"}
          </span>
        </td>
        <td className={`${cell} hidden px-2 text-right text-ink-2 tabular sm:table-cell`}>{r.best_streak}</td>
        <td className={`${cell} pl-2 pr-4 text-right text-ink-2 tabular sm:pr-5`}>{r.days_played}</td>
      </tr>
    );
  };

  return (
    <div className={`overflow-clip rounded-xl border border-line bg-card ${className}`}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-[0.7rem] uppercase tracking-[0.12em] text-muted">
            <th scope="col" className="w-12 py-2.5 pl-4 pr-1 font-medium sm:w-14 sm:pl-5">
              #
            </th>
            <th scope="col" className="px-2 py-2.5 font-medium">
              Player
            </th>
            <th scope="col" className="px-2 py-2.5 text-right font-medium">
              Streak
            </th>
            <th scope="col" className="hidden px-2 py-2.5 text-right font-medium sm:table-cell">
              Best
            </th>
            <th scope="col" className="py-2.5 pl-2 pr-4 text-right font-medium sm:pr-5">
              Days
            </th>
          </tr>
        </thead>
        <tbody>{top.map((r) => row(r))}</tbody>
        {pinned && (
          <tfoot>
            <tr aria-hidden="true">
              <td colSpan={5} className="border-t border-dashed border-line-2 p-0" />
            </tr>
            {row(pinned, true)}
          </tfoot>
        )}
      </table>
    </div>
  );
}
