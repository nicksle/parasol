/* The content contract.
 *
 * Every section component reads this union and nothing else. Nothing in
 * app/components imports a JSON file, a CMS client, or a fetch — the only
 * seam to a content backend is getPage() in source.ts.
 *
 * Adding a section type: add a variant here, then add a case to
 * SectionRenderer. The `never` branch there turns anything unhandled into a
 * type error rather than a blank panel in production. */

export type Image = {
  /** Base URL. `widths` are appended as a srcset, so this must accept a width
   *  parameter — see `srcSet()` in components/Picture.tsx. */
  src: string;
  alt: string;
  /** Intrinsic ratio, used for width/height attributes. Most of the CLS
   *  budget is this field being present. */
  width: number;
  height: number;
  credit?: string;
};

export type Door = {
  slug: string;
  name: string;
  when: string;
  line: string;
  go: string;
  image: Image;
};

type Base = {
  /** Anchor. The URL hash follows the panel in view, so this is public API —
   *  changing one breaks every link anyone has shared. */
  id: string;
  /** Rail and nav label. */
  label: string;
  /** Opt out of snapping. A panel taller than the viewport with
   *  scroll-snap-stop: always can strand a reader who can neither reach its
   *  bottom nor leave; a tall panel scrolls normally instead. */
  tall?: boolean;
  eyebrow?: string;
};

export type Section =
  | (Base & {
      kind: "hero";
      /** The heading exists for the document outline and for anyone without
       *  the animation; the intro's final frame is what a sighted visitor
       *  actually reads. */
      heading: string;
      tagline: string;
      address: string[];
      hours: string[];
      links: { label: string; to: string }[];
    })
  | (Base & { kind: "doorways"; heading: string; doors: Door[] })
  | (Base & { kind: "prose"; heading: string; body: string[] })
  | (Base & { kind: "drinks"; heading: string; menu: DrinkSection[] })
  | (Base & {
      kind: "facts";
      heading: string;
      columns: { heading: string; lines: string[] }[];
    })
  | (Base & {
      kind: "reserve";
      heading: string;
      cta: { label: string; href: string };
      email: string;
    })
  | (Base & {
      kind: "feature";
      heading: string;
      body: string[];
      image: Image;
      /** The first image on a route is the LCP candidate: eager, high
       *  priority, never lazy. Exactly one per route. */
      priority?: boolean;
    });

/* Drinks come from Mise, which generates them from the Square POS catalog.
 * The shape below is the site's shape, not Square's — source.ts does the
 * translation so that a change at the POS end cannot reach a component. */
export type Drink = {
  id: string;
  name: string;
  sub?: string;
  /** Wines carry a vintage; "NV" for non-vintage. Absent on everything else. */
  vintage?: string;
  kind: "pour" | "item";
  glass?: number;
  bottle?: number;
  price?: number;
  /** Glass and bottle sell out independently: when the open bottle blows the
   *  pour is gone but the cellar bottle is not. */
  glassAvailable: boolean;
  bottleAvailable: boolean;
  available: boolean;
  lastOne: boolean;
};

export type DrinkSection = { name: string; items: Drink[] };

export type Page = {
  slug: string;
  /** Route path, and the key getPage() is called with. */
  path: string;
  /** <title>. Written per page, which is the entire point of prerendering. */
  title: string;
  description: string;
  /** Panel that owns the document <h1>. Everything else is an <h2>. */
  sections: Section[];
  /** Only the home page opens with the parasol animation. */
  intro?: boolean;
};
