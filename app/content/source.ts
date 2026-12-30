/* The only seam to a content backend.
 *
 * Right now the pages are modules and the drinks are a JSON file that Mise
 * exports from the Square catalog. Moving to a CMS or an API means rewriting
 * getPage() and validating the response here — no component changes, because
 * components only ever see the `Section` union in types.ts.
 *
 * getPage() is async because the build calls it from a route loader, and the
 * build is where it runs: the site prerenders, so a backend reachable from CI
 * becomes static HTML for free. One that is not reachable from CI has to be
 * exported to a file first, which is exactly what Mise does. */

import type { Drink, DrinkSection, Page } from "./types";
import rawMenu from "./data/menu.json";
import { home } from "./pages/home";

/* ── drinks ──────────────────────────────────────────────────────────────
   Square's shape stops here. Everything below the translation speaks the
   site's language.

   Items without menu copy never render. Mise flags those `needsReview`: they
   exist in the POS and in the staff-facing service reference, but a guest must
   never see a terminal button label like TROUSSEAU on a public page. */

/* The Mise contract, written out rather than inferred from the sample file.
   Inferring it means the types describe whatever happened to be in stock the
   day the JSON was exported — a wine with no bottle price teaches TypeScript
   that bottle prices do not exist. Writing it out also puts the boundary
   somewhere you can see it: if this file ever comes from a fetch instead of an
   import, the runtime validator goes right here. */
type RawItem = {
  id: string;
  posName: string;
  menuName: string;
  description: string;
  producer: string;
  cuvee: string;
  grape: string;
  region: string;
  vintage: number | null;
  kind: "pour" | "plate";
  needsReview: boolean;
  available: boolean;
  stock: number | null;
  glass?: number | null;
  bottle?: number | null;
  price?: number | null;
  glassAvailable?: boolean;
  bottleAvailable?: boolean;
};

type RawMenu = {
  generatedAt: string;
  source: string;
  sections: { name: string; sortIndex: number; items: RawItem[] }[];
};

const menu = rawMenu as unknown as RawMenu;
if (!Array.isArray(menu.sections)) {
  throw new Error("menu.json has no sections — re-run `npm run export:site` in mise");
}

/* Wine reads as producer + cuvée; everything else uses its menu name. */
function nameOf(item: RawItem): string {
  if (!item.producer) return item.menuName;
  return item.cuvee ? `${item.producer} ‘${item.cuvee}’` : item.producer;
}

function subOf(item: RawItem): string | undefined {
  const sub =
    item.kind === "pour"
      ? [item.grape, item.region].filter(Boolean).join(" · ")
      : item.description;
  return sub || undefined;
}

function num(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

function toDrink(item: RawItem): Drink {
  const isPour = item.kind === "pour";
  return {
    id: item.id,
    name: nameOf(item),
    ...(subOf(item) ? { sub: subOf(item) } : {}),
    ...(isPour ? { vintage: item.vintage ? String(item.vintage) : "NV" } : {}),
    kind: isPour ? "pour" : "item",
    ...(num(item.glass) !== undefined ? { glass: num(item.glass) } : {}),
    ...(num(item.bottle) !== undefined ? { bottle: num(item.bottle) } : {}),
    ...(num(item.price) !== undefined ? { price: num(item.price) } : {}),
    glassAvailable: item.glassAvailable !== false,
    bottleAvailable: item.bottleAvailable !== false,
    available: item.available !== false,
    lastOne: item.stock === 1 && item.available !== false,
  };
}

export function drinkMenu(): DrinkSection[] {
  return menu.sections
    .map((section) => ({
      name: section.name,
      items: section.items.filter((i) => !i.needsReview).map(toDrink),
    }))
    .filter((section) => section.items.length > 0);
}

/* ── pages ───────────────────────────────────────────────────────────── */

/* One page. The three service routes are parked — see
   legacy/2026-09-06-service-routes/README.md. */
const PAGES: Page[] = [home()];

export async function getPage(path: string): Promise<Page> {
  const page = PAGES.find((p) => p.path === path);
  /* A missing page is a build-time failure, not a 404 at 2am: every path here
     is in the prerender list, so this throws while someone is still looking. */
  if (!page) throw new Error(`No page registered for "${path}"`);
  return page;
}

export async function listPages(): Promise<Page[]> {
  return PAGES;
}
