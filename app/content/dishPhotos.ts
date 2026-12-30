/* ═══════════════════════════════════════════════════════════════════════
   DISH PHOTOS — the little picture that pops out beside a dish
   ═══════════════════════════════════════════════════════════════════════

   A dish with a picture gets the pop-out; a dish without one gets nothing.
   Where a picture comes from, first match wins:

     1. PHOTOS below       put the file in public/img/dishes/ and add a line,
                           e.g.  "Croissant": "croissant.jpg"
                           Portrait, 4:5, about 640 x 800, is right.
     2. `image` in the feed   a full URL on the item, if Mise ever sends one
     3. PLACEHOLDERS       a drawing for the section, marked "Photo to come"

   BEFORE THE SITE IS PUBLIC, set USE_PLACEHOLDERS to false. Every dish that
   still has no photograph then simply has no pop-out. */

const USE_PLACEHOLDERS = true;

/** Dish name exactly as it prints on the menu -> file in public/img/dishes/ */
const PHOTOS: Record<string, string> = {};

/* Section name -> drawing. The wines are left out on purpose: a list of
   bottles does not need pictures, and it shows what "no picture" looks like. */
const PLACEHOLDERS: Record<string, string> = {
  Baked: "pastry",
  Sweet: "pastry",
  Appetizers: "plate",
  Greens: "bowl",
  Sandwiches: "plate",
  "Happy Hour": "plate",
  Plates: "plate",
  Sides: "bowl",
  Cocktails: "glass",
  "Sober curious": "glass",
};

/* The exceptions, where a dish is not what the rest of its section is. */
const PLACEHOLDER_FOR: Record<string, string> = {
  "Parasol Spritz": "glass",
  "Sancerre, by the glass": "",
};

export type DishPhoto = { src: string; placeholder: boolean };

export function dishPhoto(name: string, section: string, fromFeed?: string): DishPhoto | null {
  const base = `${import.meta.env.BASE_URL}img/dishes/`;
  const file = PHOTOS[name];
  if (file) return { src: base + file, placeholder: false };
  if (fromFeed && /^https:\/\//.test(fromFeed)) return { src: fromFeed, placeholder: false };
  const art = USE_PLACEHOLDERS && (PLACEHOLDER_FOR[name] ?? PLACEHOLDERS[section]);
  return art ? { src: `${base}placeholder-${art}.svg`, placeholder: true } : null;
}
