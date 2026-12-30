/* Mise's export, prepared for the two ways the site reads it.
 *
 * Runs as `prebuild`, so it cannot be forgotten and cannot drift: there is one
 * source file, app/content/data/menu.json, written by `npm run export:site` in
 * the mise repo, and this makes both derivatives from it.
 *
 *   public/menu.json            verbatim. Vite copies public/ as-is, so this
 *                               becomes a fetchable URL beside the page —
 *                               which is what makes the feed a RUNTIME feed
 *                               and a price change in Square land without a
 *                               redeploy.
 *
 *   app/content/data/           the bundled fallback, so the sheet is never
 *     menu.seed.json            empty. Trimmed, not different: menus only,
 *                               with serviceNote dropped. 14.5 kB gzipped
 *                               becomes 6.8, which is the difference between
 *                               fitting scripts/check-budgets.mjs and not.
 *
 * Nothing a guest can see is removed by the trim. serviceNote is written FOR
 * STAFF and must never reach a public page, so it is dropped here as well as
 * in content/feed.ts — the same rule stated at both ends of the pipe, because
 * the one that is only stated once is the one that gets edited out. */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));

const SOURCE = at("app/content/data/menu.json");
const PUBLIC = at("public/menu.json");
const SEED = at("app/content/data/menu.seed.json");

if (!existsSync(SOURCE)) {
  console.error(`
  No menu export at app/content/data/menu.json.

  In the mise checkout:
      SITE_REPO=../parasol SITE_DATA=app/content/data npm run export:site
`);
  process.exit(1);
}

const raw = readFileSync(SOURCE, "utf8");
const feed = JSON.parse(raw);

if (!Array.isArray(feed.menus)) {
  console.error(`
  ${SOURCE} has no "menus" array.

  That is the old drinks-only export shape. Re-run the export from a current
  mise: it publishes every menu now, and the site's switcher reads the list.
`);
  process.exit(1);
}

mkdirSync(dirname(PUBLIC), { recursive: true });
writeFileSync(PUBLIC, raw);

const seed = {
  generatedAt: feed.generatedAt ?? null,
  source: feed.source ?? null,
  menus: feed.menus.map((menu) => ({
    slug: menu.slug,
    name: menu.name,
    ...(menu.notes ? { notes: menu.notes } : {}),
    sections: (menu.sections ?? []).map((section) => ({
      name: section.name,
      group: section.group ?? "",
      note: section.note ?? "",
      items: (section.items ?? []).map(({ serviceNote, ...item }) => item),
    })),
  })),
};

const seedText = JSON.stringify(seed);
writeFileSync(SEED, `${seedText}\n`);

const kb = (s) => `${(gzipSync(Buffer.from(s)).length / 1024).toFixed(1)} kB gz`;
const count = feed.menus.reduce(
  (n, m) => n + (m.sections ?? []).reduce((k, s) => k + (s.items ?? []).length, 0),
  0,
);

console.log(
  `  feed  ${feed.menus.map((m) => m.slug).join(", ")} — ${count} items\n` +
    `        public/menu.json          ${kb(raw)}   fetched at runtime\n` +
    `        menu.seed.json            ${kb(seedText)}   bundled fallback\n` +
    `        generated ${feed.generatedAt} from ${feed.source}`,
);
