import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import seed from "./data/menu.seed.json";
import { dishPhoto, type DishPhoto } from "./dishPhotos";
import { SERVICE_COPY, SERVICE_ORDER } from "./menus";

/* ═══════════════════════════════════════════════════════════════════════
   LIVE MENU FEED — Mise → the site, at runtime
   ═══════════════════════════════════════════════════════════════════════

   Mise publishes one menu.json holding every menu. This reads it at RUNTIME
   rather than only bundling it, which is the difference that matters: a price
   change in Square reaches an already-deployed page on the next load, with no
   site rebuild in between. The build-time import in source.ts is the other
   half of the same data and needs a redeploy; that is what it is for.

   Where the feed comes from, first match wins:

     1. ?feed=<url>       runtime override. Point the page at any export
                          without rebuilding — the one that matters when you
                          are demoing on someone else's wifi.
     2. VITE_MENU_FEED    build-time default, if the deployed site keeps its
                          menu somewhere other than beside itself.
     3. <base>menu.json   beside the page. scripts/sync-feed.mjs puts it in
                          public/ as a prebuild step, so it is always there.

   And if none of them answer, the bundled seed takes over, so the menu is
   never empty. Nothing on the page says which one you are reading; `status`
   and `error` on the returned Feed do, for when you need to know.

   ?poll=<seconds> re-fetches on an interval. Off by default: a restaurant
   menu does not need a heartbeat. With ?poll=10 you can change a price in
   Square and watch it land without touching the page.

   THE SEED IS TRIMMED, NOT DIFFERENT. sync-feed.mjs strips the export down to
   its menus and drops serviceNote before bundling it — 14.5 kB gzipped became
   6.8, which is the difference between fitting the application JS budget and
   not. Nothing a guest can see is removed. */

const FALLBACK = "menu.json";

/* ── the shape Mise publishes ─────────────────────────────────────────────
   Written out rather than inferred from the sample file. Inferring it means
   the types describe whatever happened to be in stock the day of the export —
   a wine with no bottle price teaches TypeScript that bottle prices do not
   exist. This is also where a runtime validator would go. */
type RawItem = {
  id?: string;
  posName?: string;
  menuName?: string;
  description?: string;
  /** Written for staff ("people always assume it is vegetarian"). NEVER
   *  rendered: it is the reason this type exists rather than a passthrough. */
  serviceNote?: string;
  vintage?: number | string | null;
  kind?: "pour" | "plate";
  needsReview?: boolean;
  available?: boolean;
  stock?: number | null;
  glass?: number | null;
  bottle?: number | null;
  /** Text when one number will not do: "5.50", "2 for 7 / 6 for 19". */
  price?: number | string | null;
  glassAvailable?: boolean;
  bottleAvailable?: boolean;
  /** Not published by Mise today; used if it ever is. See dishPhotos.ts. */
  image?: string;
};

type RawSection = { name: string; group?: string; note?: string; items?: RawItem[] };
type RawMenu = { slug?: string; name?: string; notes?: string[]; sections?: RawSection[] };
type RawFeed = { generatedAt?: string; source?: string; menus?: RawMenu[] };

/* ── the shape the sheet reads ────────────────────────────────────────── */

export type MenuItem = {
  id: string;
  name: string;
  desc: string;
  price: string | null;
  soldOut: boolean;
  /** Only when it is low enough to be worth saying. */
  stock: number | null;
  /** What pops out beside the dish, or null for no pop-out. */
  photo: DishPhoto | null;
};

export type MenuGroup = {
  name: string;
  /** A heading above a run of sections — "Wine" over Sparkling/White/Red.
   *  Mise keeps a group's sections contiguous, so the view emits the heading
   *  on change rather than the data nesting. */
  group: string;
  /** A line under the section heading: add-ons and the like, which print on a
   *  menu but are modifiers in Square and must never be curated in as items. */
  note: string;
  items: MenuItem[];
};

export type Menu = {
  slug: string;
  name: string;
  when: string;
  groups: MenuGroup[];
  /** Printed small under the last dish: the raw-food advisory a menu has to
   *  carry, and the service charge. */
  notes: string[];
};

export type Feed = {
  menus: Record<string, Menu>;
  order: string[];
  generatedAt: string | null;
  source: string | null;
  status: "live" | "seed";
  error: string | null;
};

/* ── translation ─────────────────────────────────────────────────────── */

const money = (n: unknown) => (typeof n === "number" || (typeof n === "string" && n) ? String(n) : null);

/* A pour is two variations under one item — the glass can die while the cellar
   bottle lives, so both price and availability are per-variation. */
function priceOf(item: RawItem): string | null {
  if (item.kind !== "pour") return money(item.price);
  const glass = item.glassAvailable !== false ? money(item.glass) : null;
  const bottle = item.bottleAvailable !== false ? money(item.bottle) : null;
  if (glass && bottle) return `${glass} / ${bottle}`;
  if (glass) return glass;
  if (bottle) return `${bottle} btl`;
  return null;
}

function availableOf(item: RawItem): boolean {
  if (item.kind === "pour") {
    return item.glassAvailable !== false || item.bottleAvailable !== false;
  }
  return item.available !== false;
}

function toItem(item: RawItem, section: string): MenuItem {
  const base = item.menuName || item.posName || "Untitled";
  return {
    id: item.id || base,
    name: item.vintage ? `${base} ${item.vintage}` : base,
    /* description is guest-facing; serviceNote is not, and is dropped here
       rather than in the view, so no future component can reach it. */
    desc: item.description || "",
    price: priceOf(item),
    soldOut: !availableOf(item),
    stock:
      typeof item.stock === "number" && item.stock > 0 && item.stock <= 3 ? item.stock : null,
    photo: dishPhoto(base, section, item.image),
  };
}

export function normalize(raw: unknown): Omit<Feed, "status" | "error"> | null {
  const feed = raw as RawFeed | null;
  if (!feed || !Array.isArray(feed.menus)) return null;

  const menus: Record<string, Menu> = {};
  const order: string[] = [];

  for (const m of feed.menus) {
    if (!m?.slug) continue;
    const copy = SERVICE_COPY[m.slug];
    const groups = (m.sections ?? [])
      .map((section) => ({
        name: section.name,
        group: section.group || "",
        note: section.note || "",
        /* needsReview items are stubs Mise held back for a human to finish.
           They can still ride along in a section, so filter here as well as
           upstream — a terminal button label like TROUSSEAU must never reach
           a public page. */
        items: (section.items ?? []).filter((i) => !i.needsReview).map((i) => toItem(i, section.name)),
      }))
      .filter((g) => g.items.length > 0);

    if (groups.length === 0) continue;

    menus[m.slug] = {
      slug: m.slug,
      name: copy?.name || m.name || m.slug,
      when: copy?.when || "",
      groups,
      notes: m.notes ?? [],
    };
    order.push(m.slug);
  }

  if (order.length === 0) return null;

  const lead = SERVICE_ORDER.filter((slug) => order.includes(slug));
  const rest = order.filter((slug) => !lead.includes(slug));

  return {
    menus,
    order: [...lead, ...rest],
    generatedAt: feed.generatedAt ?? null,
    source: feed.source ?? null,
  };
}

/* ── the hook ────────────────────────────────────────────────────────── */

function feedUrl(): string {
  const fallback = `${import.meta.env.BASE_URL}${FALLBACK}`;
  if (typeof window === "undefined") return fallback;
  const override = new URLSearchParams(window.location.search).get("feed");
  if (override) return override;
  return import.meta.env.VITE_MENU_FEED || fallback;
}

function pollSeconds(): number {
  if (typeof window === "undefined") return 0;
  const n = Number(new URLSearchParams(window.location.search).get("poll"));
  return Number.isFinite(n) && n >= 5 ? n : 0;
}

const SEED = normalize(seed);

export function useMenuFeed(): Feed {
  const [state, setState] = useState<{
    data: ReturnType<typeof normalize>;
    status: Feed["status"];
    error: string | null;
  }>(() => ({ data: SEED, status: "seed", error: null }));

  const alive = useRef(true);

  const load = useCallback(async (url: string, signal: AbortSignal) => {
    const res = await fetch(url, { cache: "no-store", signal });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const next = normalize(await res.json());
    if (!next) throw new Error("feed parsed but held no menus");
    return next;
  }, []);

  useEffect(() => {
    alive.current = true;
    const url = feedUrl();
    const ctrl = new AbortController();

    const run = () =>
      load(url, ctrl.signal)
        .then((data) => {
          if (alive.current) setState({ data, status: "live", error: null });
        })
        .catch((err: Error) => {
          if (err.name === "AbortError" || !alive.current) return;
          /* Keep whatever is already on screen. A menu that empties itself
             because the network hiccuped is worse than a slightly old one. */
          setState((s) => ({ data: s.data, status: "seed", error: err.message || String(err) }));
        });

    run();

    const secs = pollSeconds();
    const timer = secs ? window.setInterval(run, secs * 1000) : null;

    return () => {
      alive.current = false;
      ctrl.abort();
      if (timer) window.clearInterval(timer);
    };
  }, [load]);

  const order = useMemo(() => state.data?.order ?? [], [state.data]);

  return {
    menus: state.data?.menus ?? {},
    order,
    generatedAt: state.data?.generatedAt ?? null,
    source: state.data?.source ?? null,
    status: state.status,
    error: state.error,
  };
}
