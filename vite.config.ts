import { fileURLToPath } from "node:url";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  plugins: [reactRouter()],
  resolve: {
    /* `~` is app/. Kept in step with the `paths` entry in tsconfig.json by
       hand rather than by a plugin — two lines is cheaper than a dependency,
       but they do have to move together. */
    alias: { "~": fileURLToPath(new URL("./app", import.meta.url)) },
  },
  build: {
    /* the budget in docs/vertical-pager-skeleton.md is 90 kB gzipped; warn well
       before scripts/check-budgets.mjs fails the build */
    chunkSizeWarningLimit: 250,
  },
});
