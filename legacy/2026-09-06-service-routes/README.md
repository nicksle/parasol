# The three service routes — parked 2026-09-06

`/brunch`, `/happy-hour` and `/dinner` used to be prerendered pages, one per
service, built from `app/content/pages/services.ts`. They were replaced by the
menu sheet: the doorways now open `#menu/<slug>` over the Join us panel, and
the dishes come from Mise **at runtime**, so a price change in Square reaches an
already-deployed page on the next load instead of waiting for a rebuild.

**What was given up.** Each service had its own `<title>`, description and link
preview — "we should do the happy hour" unfurled as the happy hour rather than
as the restaurant in general. The sheet cannot do that; a hash is invisible to
an unfurler.

**Getting them back** is the "both" option that was on the table and not taken:
keep these routes prerendered for crawlers and shared links, and have the
doorway buttons open the sheet for anyone already on the page. That means

1. moving these four files back,
2. re-adding them to `app/routes.ts` **and** to `prerender` in
   `react-router.config.ts` (two lists, on purpose — a route missing from the
   second still works for a visitor and still vanishes from Google),
3. porting `services.ts` to the current `Image` shape: it still builds
   photographs as `{ src, alt, width, height }` with hotlinked Unsplash URLs,
   and images are now local and named — see `app/content/media.ts`.

Everything else about them still holds.
