"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type AdminDay, type AdminLearn, type AdminOverview } from "@/lib/api";
import { LESSONS } from "@/lib/learn/curriculum";
import { useAuth } from "@/lib/auth";
import { formatClock } from "@/lib/date";
import { SLOTS } from "@/lib/site";

type Load = { state: "loading" } | { state: "denied" } | { state: "error"; message: string } | { state: "ok"; data: AdminOverview };

export function AdminView() {
  const { ready, user, isAnonymous } = useAuth();
  const [load, setLoad] = useState<Load>({ state: "loading" });

  useEffect(() => {
    if (!ready || !user || isAnonymous) return;
    let alive = true;
    api
      .adminOverview(90)
      .then((data) => alive && setLoad({ state: "ok", data }))
      .catch((e: { code?: string; message?: string }) => {
        if (!alive) return;
        setLoad(e.code === "42501" ? { state: "denied" } : { state: "error", message: e.message ?? "Failed" });
      });
    return () => {
      alive = false;
    };
  }, [ready, user, isAnonymous]);

  if (!ready) return <p className="mt-6 text-muted">Loading</p>;
  if (!user || isAnonymous)
    return (
      <div className="panel mt-8 px-5 pb-6 pt-6 text-center">
        <p className="text-ink-2">Owner only. Sign in first.</p>
        <Link href="/account" className="btn btn-go mt-4">
          Sign in
        </Link>
      </div>
    );
  if (load.state === "loading") return <p className="mt-6 text-muted">Loading</p>;
  if (load.state === "denied") return <p className="mt-6 text-ink-2">This account isn&apos;t on the owner list.</p>;
  if (load.state === "error") return <p className="mt-6 text-ink-2">Didn&apos;t load: {load.message}</p>;
  return (
    <>
      <Overview data={load.data} />
      <LearnFunnel />
    </>
  );
}

/** Noob Mode: players per level, and the account step after level 2. Hidden if the server is older. */
function LearnFunnel() {
  const [data, setData] = useState<AdminLearn | null>(null);
  useEffect(() => {
    let alive = true;
    api
      .adminLearn(90)
      .then((d) => alive && setData(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (!data) return null;
  const first = Math.max(1, data.levels[0]?.players ?? 1);
  const title = (id: string) => LESSONS.find((l) => l.id === id)?.title ?? id;
  return (
    <section className="panel mt-10 px-4 pb-5 pt-10 sm:px-5">
      <h2 className="plaque">Noob Mode</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Box label="Players" v={data.players} />
        <Box label="Guests at sign-up" v={data.atGate} />
        <Box label="Accounts past it" v={data.pastGate} />
        <Box label="Finished all" v={data.finished} />
      </div>
      <ol className="mt-5 space-y-1.5">
        {data.levels.map((r, i) => {
          const pct = Math.round((r.players / first) * 100);
          return (
            <li key={r.lesson} className="flex items-center gap-2.5 text-sm">
              <span className="font-display tabular w-6 text-right text-ink">{i + 1}</span>
              <span className="hidden w-36 truncate text-ink-2 sm:block">{title(r.lesson)}</span>
              <span className="meter h-6 flex-1">
                <span className="meter-fill" style={{ width: `${Math.max(pct, 2)}%`, ["--fill" as string]: "var(--lvl-2)" }} />
                <span className="font-display tabular absolute inset-y-0 right-2.5 flex items-center text-sm text-white [text-shadow:0_1.5px_0_rgb(0_0_0/0.4)]">
                  {r.players} ({pct}%)
                </span>
              </span>
              <span className="tabular w-12 text-right text-xs text-muted">{r.avgStars == null ? "–" : `${r.avgStars}★`}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-muted">
        All time. Bars are players who finished each level, against level 1. {data.recentPlayers} started in the last 90
        days; {data.guests} are guests.
      </p>
    </section>
  );
}

function sum(days: AdminDay[], key: keyof AdminDay) {
  return days.reduce((n, d) => n + (Number(d[key]) || 0), 0);
}

function Overview({ data }: { data: AdminOverview }) {
  const { totals, daily, weekly } = data;
  const t = totals;
  const periods: { label: string; days: AdminDay[] | null }[] = [
    { label: "Today", days: daily.slice(0, 1) },
    { label: "Last 7 days", days: daily.slice(0, 7) },
    { label: "Last 30 days", days: daily.slice(0, 30) },
    { label: "All time", days: null },
  ];
  const last30 = daily.slice(0, 30).reverse();
  const peak = Math.max(1, ...last30.map((d) => d.started));

  return (
    <div className="mt-8 flex flex-col gap-8">
      <section className="panel px-4 pb-5 pt-10 sm:px-5">
        <h2 className="plaque">Players</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-sm">
            <thead>
              <tr className="label text-left text-[0.7rem]">
                <th className="py-2 pr-2" />
                <th className="px-2 py-2 text-right">Started</th>
                <th className="px-2 py-2 text-right">Finished</th>
                <th className="px-2 py-2 text-right">6/6</th>
                <th className="px-2 py-2 text-right">New guests</th>
                <th className="px-2 py-2 text-right">New accounts</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {periods.map(({ label, days }) => (
                <tr key={label} className="border-t-2 border-ui-inner">
                  <th scope="row" className="font-display py-2.5 pr-2 text-left text-base text-ink">
                    {label}
                  </th>
                  <Num v={days ? sum(days, "started") : t.started} />
                  <Num v={days ? sum(days, "finished") : t.finished} />
                  <Num v={days ? sum(days, "solved_all") : null} />
                  <Num v={days ? sum(days, "new_guests") : t.guests} />
                  <Num v={days ? sum(days, "new_accounts") : t.accounts} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          One run per player per day, so &quot;started&quot; is also daily players. Counting since {t.first_run ?? "no runs yet"}.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Box label="Unique players" v={t.players} />
        <Box label="Came back" v={t.repeat_players} />
        <Box label="Usernames" v={t.usernames} />
        <Box label="Perfect runs" v={t.perfect} />
      </section>

      <section className="panel px-4 pb-5 pt-10 sm:px-5">
        <h2 className="plaque">Last 30 days</h2>
        <div className="flex h-40 items-end gap-[3px]" role="img" aria-label="Players per day, last 30 days">
          {last30.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.day}: ${d.started} started, ${d.finished} finished`}>
              <div className="rounded-t-[3px] border-2 border-b-0 border-ui bg-accent" style={{ height: `${Math.max(d.started ? 4 : 0, (d.started / peak) * 100)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{last30[0]?.day}</span>
          <span>peak {peak}</span>
          <span>{last30[last30.length - 1]?.day}</span>
        </div>
      </section>

      {data.puzzles && data.puzzles.length > 0 && <DropOff rows={data.puzzles} />}

      <section className="panel px-4 pb-5 pt-10 sm:px-5">
        <h2 className="plaque">By day</h2>
        <div className="well max-h-[28rem] overflow-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="sticky top-0 bg-well">
              <tr className="label text-left text-[0.7rem]">
                <th className="px-3 py-2">Day</th>
                <th className="px-2 py-2 text-right">Started</th>
                <th className="px-2 py-2 text-right">Finished</th>
                <th className="px-2 py-2 text-right">Guests</th>
                <th className="px-2 py-2 text-right">Returning</th>
                <th className="px-2 py-2 text-right">Median</th>
                <th className="px-3 py-2 text-right">Sign-ups</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {daily
                .filter((d, i) => i < 14 || d.started || d.new_guests || d.new_accounts)
                .map((d) => (
                  <tr key={d.day} className="border-t-2 border-ui-inner">
                    <td className="px-3 py-2 font-semibold text-ink">{d.day}</td>
                    <Num v={d.started} />
                    <Num v={d.finished} />
                    <Num v={d.guest_runs} />
                    <Num v={d.returning_players} />
                    <td className="px-2 py-2 text-right text-ink-2">{d.median_ms == null ? "–" : formatClock(d.median_ms)}</td>
                    <Num v={d.new_accounts} pad />
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel px-4 pb-5 pt-10 sm:px-5">
        <h2 className="plaque">By week</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="label text-left text-[0.7rem]">
              <th className="py-2">Week from</th>
              <th className="px-2 py-2 text-right">Players</th>
              <th className="px-2 py-2 text-right">Runs</th>
              <th className="px-2 py-2 text-right">Finished</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {weekly.map((w) => (
              <tr key={w.week} className="border-t-2 border-ui-inner">
                <td className="py-2 font-semibold text-ink">{w.week}</td>
                <Num v={w.players} />
                <Num v={w.started} />
                <Num v={w.finished} />
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">Weeks start on Saturday, same as the weekly leaderboard.</p>
      </section>

      <p className="text-sm text-muted">
        Page views and where visitors come from are in Vercel Analytics. Google search impressions are in Search Console.
      </p>
    </div>
  );
}

function Num({ v, pad }: { v: number | null; pad?: boolean }) {
  return <td className={`py-2 text-right text-ink ${pad ? "px-3" : "px-2"}`}>{v == null ? "–" : v.toLocaleString("en-US")}</td>;
}

function Box({ label, v }: { label: string; v: number }) {
  return (
    <div className="well px-3 py-2.5">
      <div className="label text-[0.7rem]">{label}</div>
      <div className="font-display tabular text-3xl text-ink">{v.toLocaleString("en-US")}</div>
    </div>
  );
}

function DropOff({ rows }: { rows: NonNullable<AdminOverview["puzzles"]> }) {
  const first = Math.max(1, rows[0]?.opened ?? 1);
  return (
    <section className="panel px-4 pb-5 pt-10 sm:px-5">
      <h2 className="plaque">Where players stop</h2>
      <ol className="space-y-2">
        {rows.map((r) => {
          const pct = Math.round((r.opened / first) * 100);
          return (
            <li key={r.idx} className="flex items-center gap-2.5 text-sm">
              <span className="font-display w-4 text-lg text-ink">{r.idx + 1}</span>
              <span className="meter h-6 flex-1">
                <span className="meter-fill" style={{ width: `${Math.max(pct, 3)}%`, ["--fill" as string]: "var(--good)" }} />
                <span className="font-display tabular absolute inset-y-0 right-2.5 flex items-center text-sm text-white [text-shadow:0_1.5px_0_rgb(0_0_0/0.4)]">
                  {r.opened} ({pct}%)
                </span>
              </span>
              <span className="hidden w-24 text-xs text-muted sm:block">{SLOTS[r.idx]?.label}</span>
            </li>
          );
        })}
      </ol>
      <div className="well mt-4 overflow-x-auto">
        <table className="w-full min-w-[30rem] text-sm">
          <thead>
            <tr className="label text-left text-[0.7rem]">
              <th className="px-3 py-2">Puzzle</th>
              <th className="px-2 py-2 text-right">Opened</th>
              <th className="px-2 py-2 text-right">Solved</th>
              <th className="px-2 py-2 text-right">Shown</th>
              <th className="px-2 py-2 text-right">Hint</th>
              <th className="px-2 py-2 text-right">Mistake</th>
              <th className="px-3 py-2 text-right">Median</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {rows.map((r) => (
              <tr key={r.idx} className="border-t-2 border-ui-inner">
                <td className="px-3 py-2 font-semibold text-ink">{r.idx + 1}</td>
                <Num v={r.opened} />
                <Num v={r.solved} />
                <Num v={r.revealed} />
                <Num v={r.hinted} />
                <Num v={r.missed} />
                <td className="px-3 py-2 text-right text-ink-2">{r.median_ms == null ? "–" : formatClock(r.median_ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">Last 90 days. Bars are players who reached each puzzle, against puzzle 1.</p>
    </section>
  );
}
