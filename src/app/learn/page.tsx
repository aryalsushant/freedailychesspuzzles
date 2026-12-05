import type { Metadata } from "next";
import { LearnPath } from "@/components/learn/learn-path";

export const metadata: Metadata = {
  title: "Learn Chess From Zero: Noob Mode",
  description:
    "Never played chess? 28 short levels take you from the starting position to a full game: how each piece moves, check and checkmate, castling, simple tactics and your first game against the computer.",
  alternates: { canonical: "/learn" },
};

export default function LearnPage() {
  return <LearnPath />;
}
