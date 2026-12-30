/* Performance budgets, enforced on the real build output.
 *
 * The table in docs/vertical-pager-skeleton.md is only real if something fails
 * on it, and this is that something. Runs as `postbuild`, so a build that
 * blows the budget fails locally and in CI, not in a Lighthouse run three
 * weeks later.
 *
 * JS is split into two budgets on purpose. The framework — React, React DOM
 * and the router — is a fixed cost that bought prerendering, and policing it
 * as one number means the ~105 kB floor hides the few kB of application code
 * that is the only part anyone can actually change. Split, the app budget
 * bites the moment someone reaches for a date library or an animation
 * runtime. */

import { gzipSync } from "node:zlib";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ASSETS = new URL("../build/client/assets/", import.meta.url).pathname;
const KB = 1024;

const BUDGETS = {
  "JS: framework": 110 * KB,
  /* 25 until December 2026: the room gallery is 2 of these, Contact and the
     footer 1. */
  "JS: application": 28 * KB,
  "JS: on demand": 10.5 * KB,
  CSS: 20 * KB,
};

/* Chunks dominated by node_modules. An explicit list rather than a heuristic,
   so a new vendor chunk shows up as an application overage and someone has to
   look at it on purpose. */
const FRAMEWORK = /^(entry\.client|jsx-runtime|manifest)-/;

/* Fetched after the page is up and never waited on: the hero's ivy. */
const ON_DEMAND = /^ivy-/;

const gz = (file) => gzipSync(readFileSync(join(ASSETS, file))).length;
const kb = (n) => `${(n / KB).toFixed(1)} kB`;

const files = readdirSync(ASSETS).filter((f) => statSync(join(ASSETS, f)).isFile());

const totals = { "JS: framework": 0, "JS: application": 0, "JS: on demand": 0, CSS: 0 };
const detail = [];

for (const file of files) {
  if (!/\.(js|css)$/.test(file)) continue;
  const size = gz(file);
  const bucket = file.endsWith(".css")
    ? "CSS"
    : FRAMEWORK.test(file)
      ? "JS: framework"
      : ON_DEMAND.test(file)
        ? "JS: on demand"
        : "JS: application";
  totals[bucket] += size;
  detail.push({ file, bucket, size });
}

detail.sort((a, b) => b.size - a.size);

console.log("\nBudgets (gzipped)\n");
for (const [name, budget] of Object.entries(BUDGETS)) {
  const used = totals[name];
  const pct = Math.round((used / budget) * 100);
  console.log(
    `  ${used <= budget ? "ok  " : "OVER"}  ${name.padEnd(16)} ${kb(used).padStart(9)} / ${kb(budget).padStart(9)}  ${pct}%`,
  );
}

console.log("\n  largest chunks");
for (const { file, bucket, size } of detail.slice(0, 6)) {
  console.log(`    ${kb(size).padStart(9)}  ${file}  (${bucket})`);
}

const over = Object.entries(BUDGETS).filter(([name, budget]) => totals[name] > budget);
if (over.length > 0) {
  console.error(
    `\nOver budget: ${over.map(([name]) => name).join(", ")}. ` +
      `Either take something out, or change the budget in this file and in ` +
      `docs/vertical-pager-skeleton.md — deliberately, in the same commit.\n`,
  );
  process.exit(1);
}
console.log("");
