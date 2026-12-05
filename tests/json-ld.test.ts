import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd, courseJsonLd } from "@/components/json-ld";
import { LESSONS } from "@/lib/learn/curriculum";

describe("structured data", () => {
  it("describes Noob Mode as a free course with every level", () => {
    const c = courseJsonLd({
      name: "Noob Mode",
      description: "Learn chess",
      path: "/learn",
      lessons: LESSONS.map((l) => ({ name: l.title, description: l.blurb })),
    });
    expect(c["@type"]).toBe("Course");
    expect(c.isAccessibleForFree).toBe(true);
    expect(String(c.url)).toMatch(/\/learn$/);
    expect(c.syllabusSections).toHaveLength(LESSONS.length);
    // Google asks for a provider and an offer for Course rich results
    expect(c.provider).toBeTruthy();
    expect(c.offers).toMatchObject({ price: 0 });
  });

  it("numbers breadcrumbs from 1 with absolute URLs", () => {
    const b = breadcrumbJsonLd([
      { name: "Home", href: "/" },
      { name: "Noob Mode", href: "/learn" },
    ]) as { itemListElement: { position: number; item: string }[] };
    expect(b.itemListElement.map((i) => i.position)).toEqual([1, 2]);
    expect(b.itemListElement[1].item).toMatch(/^https?:\/\/.+\/learn$/);
  });
});
