import type { Config } from "@react-router/dev/config";

/* Static site, no server.
 *
 * `ssr: false` plus a `prerender` list is the whole SEO story: every route in
 * the list is rendered to real HTML at build time, with its own <title>,
 * description and OG tags, and the output stays a folder of static files that
 * GitHub Pages can serve. See docs/vertical-pager-skeleton.md — "Decide this
 * first". A restaurant lives on search results and on link previews in
 * messages, so this is not optional here.
 *
 * `routeDiscovery: initial` stops the client asking for a route manifest it
 * will never use — every route ships in the build. */
export default {
  ssr: false,
  routeDiscovery: { mode: "initial" },

  /* GitHub Pages serves this repo from /parasol/. The workflow sets BASE_PATH;
   * locally it stays "/" so dev and the file paths in preview.html both work. */
  basename: process.env.BASE_PATH ?? "/",

  /* Every route, by hand. A list you can read is a list you notice when
   * something falls off it — and something did: /brunch, /happy-hour and
   * /dinner came off on 2026-09-06 when the menus became a runtime sheet.
   * See legacy/2026-09-06-service-routes/README.md. */
  prerender: ["/"],
} satisfies Config;
