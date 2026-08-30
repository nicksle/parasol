import { type RouteConfig, index, route } from "@react-router/dev/routes";

/* Every route here must also appear in `prerender` in react-router.config.ts.
 * They are two lists on purpose: this one is what the app can render, that one
 * is what ships as HTML. A route missing from the prerender list still works
 * for a visitor who is already on the site and still vanishes from Google. */
export default [
  index("routes/home.tsx"),
  route("brunch", "routes/brunch.tsx"),
  route("happy-hour", "routes/happy-hour.tsx"),
  route("dinner", "routes/dinner.tsx"),
] satisfies RouteConfig;
