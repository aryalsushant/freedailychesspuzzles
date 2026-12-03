import { countryFlag, countryName } from "@/lib/countries";
import { formatClock } from "@/lib/date";
import { describePenalties, explainPenalties, penaltyMs, penaltyParts } from "@/lib/scoring";
import { PUZZLES_PER_DAY } from "@/lib/site";
import type { LeaderboardRow, Period, PeriodRow, StreakRow } from "@/lib/types";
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
  /** When set, other players' rows get a Follow / Following toggle. */
  onFollow?: (row: LeaderboardRow) => void;
}

// Sticky cells need an opaque background; this matches bg-accent/10 over the card.
const PINNED_ME_BG = "!bg-[color-mix(in_srgb,var(--link)_10%,var(--card))]";
const MEDALS = ["#FFC83D", "#C9D0EA", "#E0A36B"];

const TABLE = "card overflow-clip";
/** Inside a panel a second frame is too much; compact tables sit in an inset well instead. */
const TABLE_COMPACT = "well overflow-clip";
const HEAD_ROW = "label border-b-2 border-ui-inner bg-paper-2 text-left !text-[0.75rem]";
const ROW_ME = "bg-accent/10 outline outline-2 -outline-offset-2 outline-accent";
// Sticky cells leave the row box behind, so a pinned row marks itself with a bar instead.
const PINNED_BAR = "";
const ROW = "even:bg-paper/50 transition-colors hover:bg-paper-2/70";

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
  onFollow,
}: LeaderboardTableProps) {
  if (!rows.length) return <EmptyBoard>{empty ?? "No finishers yet."}</EmptyBoard>;
  const { top, pinned } = split(rows, limit);
  const h = compact ? "h-12" : "h-14";

  return (
    <div className={`${compact ? TABLE_COMPACT : TABLE} ${className}`}>
      {/* fixed layout in compact tables, so long names truncate instead of pushing the time out of view */}
      <table className={`w-full border-collapse text-sm ${compact ? "table-fixed" : ""}`}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className={HEAD_ROW}>
            <th scope="col" className="w-14 py-2.5 pl-3 pr-1 font-semibold sm:w-16 sm:pl-4">
              Rank
            </th>
            <th scope="col" className="px-2 py-2.5 font-semibold">
              Player
            </th>
            <th scope="col" className={`px-2 py-2.5 text-right font-semibold ${compact ? "w-16" : ""}`}>
              Solved
            </th>
            {!compact && (
              <th scope="col" className="hidden px-2 py-2.5 text-right font-semibold sm:table-cell">
                Penalties
              </th>
            )}
            <th scope="col" className={`py-2.5 pl-2 pr-4 text-right font-semibold sm:pr-5 ${compact ? "w-[4.5rem]" : ""}`}>
              Time
            </th>
          </tr>
        </thead>
        <tbody>
          {top.map((r, i) => (
            <DailyRow key={`${r.rank}-${r.username ?? `anon-${i}`}`} row={r} compact={compact} h={h} onFollow={onFollow} />
          ))}
        </tbody>
        {pinned && (
          <tfoot>
            <tr aria-hidden="true">
              <td colSpan={compact ? 4 : 5} className="h-0 border-t border-line p-0" />
            </tr>
            <DailyRow row={pinned} compact={compact} h={h} sticky />
          </tfoot>
        )}
      </table>
    </div>
  );
}

function DailyRow({
  row,
  compact,
  h,
  sticky,
  onFollow,
}: {
  row: LeaderboardRow;
  compact: boolean;
  h: string;
  sticky?: boolean;
  onFollow?: (row: LeaderboardRow) => void;
}) {
  const parts = penaltyParts(row);
  const pen = penaltyMs(parts);
  const desc = describePenalties(parts);
  const me = row.is_me;
  const cell = `py-1.5 ${sticky ? "sticky bottom-0 bg-card" : ""} ${me && sticky ? PINNED_ME_BG : ""}`;

  return (
    <tr aria-current={me ? "true" : undefined} className={`${h} ${me ? (sticky ? "" : ROW_ME) : ROW}`}>
      <td className={`${cell} pl-3 pr-1 align-middle sm:pl-4 ${me && sticky ? PINNED_BAR : ""}`}>
        <Rank n={row.rank} />
      </td>
      <td className={`${cell} min-w-0 px-2`}>
        <span className="flex min-w-0 items-center gap-2">
          <Player username={row.username} country={row.country} streak={row.streak} me={me} />
          {onFollow && !me && row.username && <FollowButton row={row} onFollow={onFollow} />}
        </span>
        {!compact && desc && (
          <p className="mt-0.5 pl-7 text-xs text-muted sm:hidden" title={explainPenalties(parts)}>
            {desc}
          </p>
        )}
      </td>
      <td
        className={`${cell} tabular px-2 text-right font-bold ${row.solved === PUZZLES_PER_DAY ? "text-ink" : "text-muted"}`}
      >
        {row.solved}/{PUZZLES_PER_DAY}
      </td>
      {!compact && (
        <td className={`${cell} hidden px-2 text-right sm:table-cell`} title={explainPenalties(parts)}>
          {pen ? (
            <span className="block leading-tight">
              <span className="tabular text-xs font-bold text-bad">+{formatClock(pen)}</span>
              <span className="block text-xs text-muted">{desc}</span>
            </span>
          ) : (
            <span className="rounded-full bg-good/15 px-2 py-0.5 text-xs font-semibold text-good">Clean</span>
          )}
        </td>
      )}
      <td className={`${cell} tabular pl-2 pr-4 text-right text-[0.95rem] font-bold text-ink sm:pr-5`}>
        {formatClock(row.total_ms)}
      </td>
    </tr>
  );
}

type Followable = { username: string | null; following?: boolean };

function FollowButton<T extends Followable>({ row, onFollow }: { row: T; onFollow: (row: T) => void }) {
  const on = Boolean(row.following);
  return (
    <button
      type="button"
      onClick={() => onFollow(row)}
      aria-pressed={on}
      aria-label={`${on ? "Unfollow" : "Follow"} ${row.username}`}
      className={`btn btn-sm ml-auto h-7 shrink-0 rounded-lg border-2 px-2.5 text-[0.7rem] ${on ? "btn-dark" : ""}`}
    >
      {on ? "Following" : "Follow"}
    </button>
  );
}

/**
 * "This week" (total time over the week's sets) or "All time" (average per
 * day). Ranked by the server: puzzles solved first, then time.
 */
export function PeriodTable({
  rows,
  period,
  caption,
  empty,
  onFollow,
}: {
  rows: PeriodRow[];
  period: Period;
  caption: string;
  empty?: React.ReactNode;
  onFollow?: (row: PeriodRow) => void;
}) {
  if (!rows.length) return <EmptyBoard>{empty ?? "No finishers yet."}</EmptyBoard>;
  const { top, pinned } = split(rows, 100);
  const all = period === "all";
  const line = (r: PeriodRow, sticky = false) => {
    const me = r.is_me;
    const cell = `py-1.5 ${sticky ? "sticky bottom-0 bg-card" : ""} ${me && sticky ? PINNED_ME_BG : ""}`;
    return (
      <tr key={`${r.rank}-${r.username}`} aria-current={me ? "true" : undefined} className={`h-14 ${me ? (sticky ? "" : ROW_ME) : ROW}`}>
        <td className={`${cell} pl-3 pr-1 align-middle sm:pl-4 ${me && sticky ? PINNED_BAR : ""}`}>
          <Rank n={r.rank} />
        </td>
        <td className={`${cell} min-w-0 px-2`}>
          <span className="flex min-w-0 items-center gap-2">
            <Player username={r.username} country={r.country} streak={r.streak} me={me} />
            {onFollow && !me && <FollowButton row={r} onFollow={onFollow} />}
          </span>
        </td>
        <td className={`${cell} tabular hidden px-2 text-right font-bold text-muted sm:table-cell`}>{r.days}</td>
        <td className={`${cell} tabular px-2 text-right font-bold text-ink`}>
          {all ? `${Number(r.avg_solved).toFixed(1)}/${PUZZLES_PER_DAY}` : `${r.solved}/${r.days * PUZZLES_PER_DAY}`}
        </td>
        <td className={`${cell} tabular pl-2 pr-4 text-right text-[0.95rem] font-bold text-ink sm:pr-5`}>
          {formatClock(all ? r.avg_ms : r.total_ms)}
        </td>
      </tr>
    );
  };

  return (
    <div className={TABLE}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className={HEAD_ROW}>
            <th scope="col" className="w-14 py-2.5 pl-3 pr-1 font-semibold sm:w-16 sm:pl-4">
              Rank
            </th>
            <th scope="col" className="px-2 py-2.5 font-semibold">
              Player
            </th>
            <th scope="col" className="hidden px-2 py-2.5 text-right font-semibold sm:table-cell">
              Days
            </th>
            <th scope="col" className="px-2 py-2.5 text-right font-semibold">
              {all ? "Avg solved" : "Solved"}
            </th>
            <th scope="col" className="py-2.5 pl-2 pr-4 text-right font-semibold sm:pr-5">
              {all ? "Avg time" : "Total time"}
            </th>
          </tr>
        </thead>
        <tbody>{top.map((r) => line(r))}</tbody>
        {pinned && (
          <tfoot>
            <tr aria-hidden="true">
              <td colSpan={5} className="h-0 border-t border-line p-0" />
            </tr>
            {line(pinned, true)}
          </tfoot>
        )}
      </table>
    </div>
  );
}

function Rank({ n }: { n: number }) {
  if (n <= 3) {
    return (
      <span
        className="font-display tabular grid size-8 place-items-center rounded-full border-[2.5px] border-ui text-base text-ui shadow-[inset_0_2px_0_rgb(255_255_255/0.5)]"
        style={{ background: MEDALS[n - 1] }}
        aria-label={`Rank ${n}`}
      >
        {n}
      </span>
    );
  }
  return (
    <span className="tabular inline-block w-8 text-center text-sm font-bold text-muted" aria-label={`Rank ${n}`}>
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
  username: string | null;
  country: string | null;
  streak?: number;
  me: boolean;
}) {
  const flag = countryFlag(country);
  return (
    <span className="flex min-w-0 items-center gap-2">
      {flag ? (
        <span role="img" aria-label={countryName(country)} title={countryName(country)} className="w-5 shrink-0 text-base leading-none">
          {flag}
        </span>
      ) : (
        <span aria-hidden="true" className="inline-block w-5 shrink-0" />
      )}
      {username ? (
        <span className="truncate font-semibold text-ink">{username}</span>
      ) : (
        <span className="truncate font-semibold text-muted">Anonymous</span>
      )}
      {me && (
        <span className="shrink-0 rounded-full border border-line bg-accent px-1.5 text-[0.7rem] font-bold leading-4 text-accent-ink">
          You
        </span>
      )}
      {streak ? <StreakFlame n={streak} className="shrink-0" /> : null}
    </span>
  );
}

function EmptyBoard({ children }: { children: React.ReactNode }) {
  return (
    <div className="well flex flex-col items-center px-6 py-10 text-center">
      <span className="grid size-14 place-items-center rounded-full border-[2.5px] border-ui bg-card text-ui shadow-[0_3px_0_var(--ui)]" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8.5 21h7M9.5 18h5" />
        </svg>
      </span>
      <p className="font-display mt-4 text-xl text-ink">Empty</p>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">{children}</p>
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
    const cell = `py-1.5 ${sticky ? "sticky bottom-0 bg-card" : ""} ${tint}`;
    return (
      <tr
        key={`${r.rank}-${r.username}`}
        aria-current={r.is_me ? "true" : undefined}
        className={`h-14 ${r.is_me ? (sticky ? "" : ROW_ME) : ROW}`}
      >
        <td className={`${cell} pl-3 pr-1 sm:pl-4 ${r.is_me && sticky ? PINNED_BAR : ""}`}>
          <Rank n={r.rank} />
        </td>
        <td className={`${cell} min-w-0 px-2`}>
          <Player username={r.username} country={r.country} me={r.is_me} />
        </td>
        <td className={`${cell} px-2 text-right`}>
          <span className="inline-flex items-center justify-end">
            {r.streak > 0 ? (
              <StreakFlame n={r.streak} className="!text-sm !text-ink" />
            ) : (
              <span className="tabular font-bold text-muted">0</span>
            )}
          </span>
        </td>
        <td className={`${cell} tabular hidden px-2 text-right font-bold text-ink-2 sm:table-cell`}>{r.best_streak}</td>
        <td className={`${cell} tabular pl-2 pr-4 text-right font-bold text-ink-2 sm:pr-5`}>{r.days_played}</td>
      </tr>
    );
  };

  return (
    <div className={`${TABLE} ${className}`}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className={HEAD_ROW}>
            <th scope="col" className="w-14 py-2.5 pl-3 pr-1 font-semibold sm:w-16 sm:pl-4">
              Rank
            </th>
            <th scope="col" className="px-2 py-2.5 font-semibold">
              Player
            </th>
            <th scope="col" className="px-2 py-2.5 text-right font-semibold">
              Streak
            </th>
            <th scope="col" className="hidden px-2 py-2.5 text-right font-semibold sm:table-cell">
              Best
            </th>
            <th scope="col" className="py-2.5 pl-2 pr-4 text-right font-semibold sm:pr-5">
              Days
            </th>
          </tr>
        </thead>
        <tbody>{top.map((r) => row(r))}</tbody>
        {pinned && (
          <tfoot>
            <tr aria-hidden="true">
              <td colSpan={5} className="h-0 border-t border-line p-0" />
            </tr>
            {row(pinned, true)}
          </tfoot>
        )}
      </table>
    </div>
  );
}
