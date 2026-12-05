import type { Metadata } from "next";
import { JsonLd, breadcrumbJsonLd, courseJsonLd } from "@/components/json-ld";
import { LearnPath } from "@/components/learn/learn-path";
import { LESSONS } from "@/lib/learn/curriculum";

export const metadata: Metadata = {
  title: "Learn Chess From Zero: Noob Mode",
  description:
    "Never played chess? 28 short levels take you from the starting position to a full game: how each piece moves, check and checkmate, castling, simple tactics and your first game against the computer.",
  alternates: { canonical: "/learn" },
};

export default function LearnPage() {
  return (
    <>
      <JsonLd
        data={[
          courseJsonLd({
            name: "Noob Mode: learn chess from zero",
            description: metadata.description as string,
            path: "/learn",
            lessons: LESSONS.map((l) => ({ name: l.title, description: l.blurb })),
          }),
          breadcrumbJsonLd([
            { name: "Home", href: "/" },
            { name: "Noob Mode", href: "/learn" },
          ]),
        ]}
      />
      <LearnPath />
    </>
  );
}
