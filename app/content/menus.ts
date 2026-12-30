/* Editorial copy for the services.
 *
 * Mise's three-layer model puts price, availability and dish names in Square
 * (canonical), descriptions and allergens in Square custom attributes
 * (presentation), and everything stable in this repo (editorial). Service
 * hours are editorial: they do not live in a POS catalog and should not be
 * invented into one.
 *
 * So this file is small on purpose. The dishes come from the feed
 * (content/feed.ts); what is written here is what the catalog has no opinion
 * about.
 *
 * The hours are the winter ones from parasolsf.com, December 2026. When they
 * change, visit.ts changes with them. */

export type ServiceCopy = { name: string; when: string };

export const SERVICE_COPY: Record<string, ServiceCopy> = {
  /* The slug stays `brunch` so the feed, the hash and any shared link keep
     working — Parasol calls the service Daytime, not brunch. */
  brunch: {
    name: "Daytime",
    when: "Wed – Sun · 9am – 3pm",
  },
  "happy-hour": {
    name: "Happy Hour",
    when: "Wed – Sun · 3 – 5pm",
  },
  dinner: {
    name: "Dinner",
    when: "Wed – Sat 4 – 9pm · Sun 4 – 8pm",
  },
  drinks: {
    name: "Drinks",
    when: "All service",
  },
};

/* The order the switcher leads with. Anything else Mise publishes — drinks
   today, a bar snacks list later — appears after these without a code change. */
export const SERVICE_ORDER = ["brunch", "happy-hour", "dinner"];
