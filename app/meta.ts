import type { Page } from "./content/types";
import { SITE_NAME, SITE_URL, absolute } from "./site";

/* The prerendered <head>. This is the whole payoff of framework mode: four
 * routes, four different titles and descriptions and preview cards, all of it
 * in the HTML before a single byte of JavaScript runs. */
export function pageMeta(page: Page | undefined) {
  if (!page) return [{ title: SITE_NAME }];

  /* The card image: the first real photograph on the page. The home page has
     none yet — its doorway shots belong to the doors, not to the page — so it
     falls back to the dinner room, which is the most representative. */
  const firstImage = page.sections.find(
    (s): s is Extract<typeof s, { kind: "feature" }> => s.kind === "feature",
  )?.image;
  const image = firstImage?.src ?? null;
  const url = page.path === "/" ? `${SITE_URL}/` : absolute(page.path.slice(1));

  return [
    { title: page.title },
    { name: "description", content: page.description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:title", content: page.title },
    { property: "og:description", content: page.description },
    { property: "og:url", content: url },
    ...(image
      ? [
          { property: "og:image", content: `${image}&w=1200&h=630` },
          { property: "og:image:width", content: "1200" },
          { property: "og:image:height", content: "630" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ name: "twitter:card", content: "summary" }]),
    { tagName: "link", rel: "canonical", href: url },
  ];
}
