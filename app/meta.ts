import type { Page } from "./content/types";
import { INDEXED, SITE_NAME, SITE_URL, absolute } from "./site";

/* The prerendered <head>. This is the whole payoff of framework mode: four
 * routes, four different titles and descriptions and preview cards, all of it
 * in the HTML before a single byte of JavaScript runs. */
export function pageMeta(page: Page | undefined) {
  if (!page) return [{ title: SITE_NAME }];

  /* The card image is named by the page (content/pages/home.ts), falling back
     to the first feature photograph on a page that has one. It used to be
     found by searching the sections, which stopped working the moment the
     representative picture was one of eight in a carousel — an unfurler
     showing a blurred corner of a patio is worse than showing nothing.

     The URL must be absolute and it must be a real file: a relative og:image
     is simply dropped by every unfurler, which is the failure this whole
     prerendering exercise exists to avoid. */
  const chosen =
    page.card ??
    page.sections.find((s): s is Extract<typeof s, { kind: "feature" }> => s.kind === "feature")
      ?.image;
  const image = chosen
    ? absolute(`img/${chosen.name}-${chosen.widths[chosen.widths.length - 1]}.jpg`)
    : null;
  const url = page.path === "/" ? `${SITE_URL}/` : absolute(page.path.slice(1));

  return [
    { title: page.title },
    ...(INDEXED ? [] : [{ name: "robots", content: "noindex, nofollow" }]),
    { name: "description", content: page.description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:title", content: page.title },
    { property: "og:description", content: page.description },
    { property: "og:url", content: url },
    ...(image && chosen
      ? [
          { property: "og:image", content: image },
          { property: "og:image:alt", content: chosen.alt },
          { property: "og:image:width", content: String(chosen.width) },
          { property: "og:image:height", content: String(chosen.height) },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ name: "twitter:card", content: "summary" }]),
    { tagName: "link", rel: "canonical", href: url },
  ];
}
