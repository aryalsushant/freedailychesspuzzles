import type { Metadata } from "next";
import { FreePlay } from "@/components/learn/free-play";

export const metadata: Metadata = {
  title: "Play chess against the computer",
  description:
    "A free practice game against a beginner-friendly computer. Three levels, play White or Black, take back moves and ask for a hint. No sign-up.",
  alternates: { canonical: "/learn/play" },
};

export default function PlayPage() {
  return <FreePlay />;
}
