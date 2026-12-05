import { SITE } from "@/lib/site";

type Json = Record<string, unknown>;

/** Renders schema.org data. "<" is escaped so the payload cannot close the script tag. */
export function JsonLd({ data }: { data: Json | Json[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function absoluteUrl(path: string): string {
  return path.startsWith("http") ? path : `${SITE.url}${path === "/" ? "" : path}`;
}

export interface Crumb {
  name: string;
  href: string;
}

export function breadcrumbJsonLd(items: Crumb[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.href),
    })),
  };
}

const ORG_ID = `${SITE.url}/#organization`;
const SITE_ID = `${SITE.url}/#website`;

/** WebSite + Organization, rendered once in the root layout. */
export function SiteJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": ORG_ID,
            name: SITE.name,
            url: SITE.url,
            logo: { "@type": "ImageObject", url: `${SITE.url}/apple-icon`, width: 180, height: 180 },
          },
          {
            "@type": "WebSite",
            "@id": SITE_ID,
            name: SITE.name,
            alternateName: SITE.domain,
            url: SITE.url,
            description: SITE.description,
            inLanguage: "en",
            publisher: { "@id": ORG_ID },
          },
        ],
      }}
    />
  );
}

/** The daily game itself. Render on the home page. */
export function HomeJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": ["VideoGame", "WebApplication"],
        "@id": `${SITE.url}/#game`,
        name: SITE.name,
        url: SITE.url,
        description: SITE.description,
        applicationCategory: "GameApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        gamePlatform: "Web browser",
        genre: ["Puzzle", "Chess"],
        playMode: "SinglePlayer",
        isAccessibleForFree: true,
        inLanguage: "en",
        image: `${SITE.url}/opengraph-image`,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock" },
        publisher: { "@id": ORG_ID },
        isPartOf: { "@id": SITE_ID },
      }}
    />
  );
}

export function itemListJsonLd(name: string, items: Crumb[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      url: absoluteUrl(it.href),
    })),
  };
}

/**
 * Noob Mode as a free online course, with its levels as the syllabus. Course
 * rich results ask for a provider, a description and an offer.
 */
export function courseJsonLd(c: { name: string; description: string; path: string; lessons: { name: string; description: string }[] }): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.name,
    description: c.description,
    url: absoluteUrl(c.path),
    provider: { "@id": ORG_ID },
    inLanguage: "en",
    isAccessibleForFree: true,
    educationalLevel: "Beginner",
    teaches: "How to play chess",
    offers: { "@type": "Offer", category: "Free", price: 0, priceCurrency: "USD" },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: "PT2H" },
    syllabusSections: c.lessons.map((l) => ({ "@type": "Syllabus", name: l.name, description: l.description })),
  };
}
