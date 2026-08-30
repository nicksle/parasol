/* Flattens the build for a project-page host, and writes 404.html.
 *
 * GitHub Pages serves this repo at nicksle.github.io/parasol/, so the router
 * basename and Vite's asset base are both "/parasol/" in CI. React Router
 * takes that literally and prerenders into build/client/parasol/… — correct
 * for a site living at that path on a server, wrong for an artifact whose own
 * root already IS /parasol/. Left alone it would deploy to /parasol/parasol/.
 *
 * So: lift the basename directory up to the build root. The asset URLs inside
 * the HTML stay absolute (/parasol/assets/…) and resolve correctly once the
 * host puts the artifact at that path.
 *
 * Also promotes the SPA fallback to 404.html. Every real route is prerendered,
 * so this only catches typos — and it boots the app, so a mistyped URL lands
 * on the site's own error screen rather than GitHub's. */

import { cpSync, existsSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";

const CLIENT = new URL("../build/client/", import.meta.url).pathname;
const base = process.env.BASE_PATH ?? "/";
const nested = base.replace(/^\/|\/$/g, "");

/* With base "/" the prerendered home takes index.html and the fallback gets a
   name of its own. With a nested base the home page moves into the basename
   directory and the fallback inherits index.html. Handle both. */
const explicit = join(CLIENT, "__spa-fallback.html");
const fallback = existsSync(explicit) ? explicit : join(CLIENT, "index.html");

if (existsSync(fallback)) {
  cpSync(fallback, join(CLIENT, "404.html"));
  if (explicit === fallback) rmSync(explicit);
}

if (nested && existsSync(join(CLIENT, nested))) {
  const from = join(CLIENT, nested);
  for (const entry of readdirSync(from)) {
    const target = join(CLIENT, entry);
    rmSync(target, { recursive: true, force: true });
    renameSync(join(from, entry), target);
  }
  rmSync(from, { recursive: true, force: true });
  console.log(`pages-layout: lifted ${nested}/ to the build root for BASE_PATH=${base}`);
}
