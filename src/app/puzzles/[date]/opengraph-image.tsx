import { getDayPage } from "@/lib/archive";
import { formatLongDate } from "@/lib/date";
import { OG_SIZE, renderSetCard } from "@/lib/og";

export const alt = "Daily chess puzzle set: the first puzzle's position";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const page = await getDayPage(date);
  if (page.status !== "ok") {
    return renderSetCard(null, { headline: "Six new chess puzzles every day" });
  }
  const { set } = page;
  const shortDate = formatLongDate(set.day).replace(/^\w+, /, "").replace(/, \d{4}$/, "");
  return renderSetCard(set, {
    kicker: set.isToday ? "Today's puzzles" : "From the archive",
    headline: `Chess puzzles for ${shortDate}`,
  });
}
