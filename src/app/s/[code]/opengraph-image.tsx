import { dayOfSet, decodeResult } from "@/lib/share-code";
import { OG_SIZE, renderResultCard, renderSetCard } from "@/lib/og";

export const alt = "A daily chess puzzle result: score, time and six outcome tiles";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return [{ code: "1-cccccc-120" }];
}

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const r = decodeResult(code);
  if (!r) return renderSetCard(null, { headline: "Six new chess puzzles every day" });
  return renderResultCard({ ...r, day: dayOfSet(r.number) });
}
