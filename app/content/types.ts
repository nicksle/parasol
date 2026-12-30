/* The content contract.
 *
 * Every section component reads this union and nothing else. Nothing in
 * app/components imports a JSON file, a CMS client, or a fetch — the only
 * seams to a backend are getPage() in source.ts (build time) and
 * content/feed.ts (runtime, the menus).
 *
 * Adding a section type: add a variant here, then add a case to
 * SectionRenderer. The `never` branch there turns anything unhandled into a
 * type error rather than a blank panel in production. */

export type Image = {
  /** Key into content/data/images.json. Files are public/img/<name>-<w>.<ext>;
   *  see content/media.ts and scripts/derive-images.py. Never a URL — a
   *  hotlinked photograph is a pitch opened on bad wifi showing grey plates. */
  name: string;
  alt: string;
  /** Intrinsic size of the original. Most of the CLS budget is these two
   *  fields being present, and they are generated, never typed. */
  width: number;
  height: number;
  /** Derived widths, ascending. Becomes the srcset. */
  widths: number[];
  credit?: string;
};

/** The three ways in. `slug` is also the menu's slug in the Mise feed and the
 *  URL hash the sheet opens on, so all three stay in step by construction. */
export type Door = {
  slug: string;
  /** The menu it opens; its own, unless that one is not published. */
  opens: string;
  name: string;
  when: string;
  line: string;
  go: string;
  image: Image;
};

/** One frame in the carousel. x/y/w are percentages of the CYCLE, never of the
 *  viewport — see content/mosaic.ts for why. */
export type MosaicTile = {
  image: Image;
  /** Focal plane. mid is sharp; far and near are blurred and scaled. */
  plane: "far" | "mid" | "near";
  x: number;
  y: number;
  w: number;
  /** Under the photograph in the gallery. */
  caption: string;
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
      /** One \n per line break. */
      tagline: string;
      address: string[];
      hours: string[];
      links: { label: string; to: string }[];
    })
  | (Base & { kind: "doorways"; heading: string; doors: Door[] })
  | (Base & {
      kind: "mosaic";
      /** Two halves because they are choreographed separately: the first line
       *  arrives on the site's ordinary reveal, the second is wiped in like
       *  handwriting. One string could not be told apart. */
      heading: { lead: string; turn: string };
      /** The button that opens the gallery. */
      open: string;
      tiles: MosaicTile[];
    })
  | (Base & { kind: "prose"; heading: string; body: string[] })
  | (Base & { kind: "drinks"; heading: string; menu: DrinkSection[] })
  | (Base & {
      kind: "facts";
      heading: string;
      columns: { heading: string; lines: string[] }[];
    })
  | (Base & { kind: "contact"; heading: string; body: string })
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
 * translation so that a change at the POS end cannot reach a component.
 *
 * This is the BUILD-TIME path, used by the parked drinks panel. The live
 * menus the sheet shows take the runtime path in content/feed.ts instead. */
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
  /** Card image for the <head>. Named rather than derived from the sections,
   *  because none of the three panels has a single representative photograph
   *  any more — the carousel has eight and the doorways have one each. */
  card?: Image;
};
