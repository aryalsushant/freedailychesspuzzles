"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { setNumber, todayUTC } from "@/lib/date";
import type { DailySet } from "@/lib/types";
import { useNow } from "./clock";
import { DailyPlayer } from "./daily-player";

/**
 * Today's set. The page HTML may be cached across midnight UTC, so the client
 * checks the date and fetches the new set when the cached one is stale. If the
 * day changes while someone is playing, a banner offers the new set; the live
 * engine refuses moves for the old one.
 */
export function TodayPlayer({ initial, heading }: { initial: DailySet; heading?: React.ReactNode }) {
  const [set, setSet] = useState(initial);
  const [loading, setLoading] = useState(false);
  const now = useNow(true, 10_000);
  const today = now ? todayUTC(new Date(now)) : set.day;
  const rolledOver = today !== set.day;

  // First load with a stale cached page: swap in the new set straight away.
  useEffect(() => {
    if (initial.day === todayUTC()) return;
    let alive = true;
    api.getDaily().then((s) => alive && setSet(s)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [initial.day]);

  const loadNew = async () => {
    setLoading(true);
    try {
      setSet(await api.getDaily());
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {rolledOver && (
        <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3" role="status">
          <p className="font-semibold text-ink">
            Midnight UTC: set No. {setNumber(today)} is out. No. {set.number} is now in the archive for practice.
          </p>
          <button type="button" onClick={loadNew} disabled={loading} className="btn btn-primary btn-sm">
            {loading ? "Loading…" : "Play the new set"}
          </button>
        </div>
      )}
      <DailyPlayer key={set.day} set={set} heading={heading} />
    </>
  );
}
