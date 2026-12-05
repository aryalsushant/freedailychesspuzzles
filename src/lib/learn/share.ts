import { SITE } from "@/lib/site";

/** What the Share button sends: the level, its stars and a link with the level's preview card. */
export function shareText(index: number, title: string, stars: number, id: string) {
  const row = "★".repeat(stars) + "☆".repeat(3 - stars);
  return `${SITE.name}, Noob Mode\nLevel ${index + 1}: ${title} ${row}\nhttps://${SITE.domain}/learn/${id}`;
}
