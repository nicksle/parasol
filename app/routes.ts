import { type RouteConfig, index } from "@react-router/dev/routes";

/* Every route here must also appear in `prerender` in react-router.config.ts.
 * They are two lists on purpose: this one is what the app can render, that one
 * is what ships as HTML. A route missing from the prerender list still works
 * for a visitor who is already on the site and still vanishes from Google.
 *
 * One route, for now. The three service routes are parked in
 * legacy/2026-09-06-service-routes/ — the menus are a sheet over the home page
 * now, fed from Mise at runtime. That README is where the trade is written
 * down, because "no /dinner page" is a real cost and not an oversight. */
export default [index("routes/home.tsx")] satisfies RouteConfig;
