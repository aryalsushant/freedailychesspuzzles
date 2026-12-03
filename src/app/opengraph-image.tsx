import { currentDay, getDayPage } from "@/lib/archive";
import { OG_SIZE, renderSetCard } from "@/lib/og";

export const alt = "Today's free daily chess puzzles: the first puzzle's position";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const page = await getDayPage(await currentDay());
  return renderSetCard(page.status === "ok" ? page.set : null, {
    kicker: "Free · Every day at 00:00 UTC",
    headline: "Six new chess puzzles every day",
  });
}
