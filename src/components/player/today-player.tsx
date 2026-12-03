"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { todayUTC } from "@/lib/date";
import type { DailySet } from "@/lib/types";
import { DailyPlayer } from "./daily-player";

/**
 * Today's set. The page HTML may be cached across midnight UTC, so the client
 * checks the date and fetches the new set when the cached one is stale.
 */
export function TodayPlayer({ initial, heading }: { initial: DailySet; heading?: React.ReactNode }) {
  const [set, setSet] = useState(initial);
  useEffect(() => {
    if (set.day === todayUTC()) return;
    let alive = true;
    api.getDaily().then((s) => alive && setSet(s)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [set.day]);
  return <DailyPlayer key={set.day} set={set} heading={heading} />;
}
