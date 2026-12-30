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

   The drawings are for working with: `npm run dev` and the preview show them,
   the built site does not. There, a dish with no photograph has no pop-out. */

const USE_PLACEHOLDERS = import.meta.env.DEV || import.meta.env.VITE_PLACEHOLDERS === "1";

/** Dish name exactly as it prints on the menu -> file in public/img/dishes/ */
const PHOTOS: Record<string, string> = {};

/* Section name -> drawing. The wines are left out on purpose: a list of
   bottles does not need pictures, and it shows what "no picture" looks like. */
const PLACEHOLDERS: Record<string, string> = {
  "To start": "glass",
  "Breakfast-y": "plate",
  "Salad-ish": "bowl",
  Baked: "pastry",
  Handheld: "plate",
  "On the side": "plate",
  "For the table": "plate",
  "Bistro plates": "plate",
  "Sweet finish": "pastry",
  Cocktails: "glass",
  "Sober curious": "glass",
};

/* The exceptions, where a dish is not what the rest of its section is. */
const PLACEHOLDER_FOR: Record<string, string> = {
  "Oysters & Bubbles*": "plate",
  "Yogurt Parfait": "bowl",
  "Fresh Fruit": "bowl",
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
