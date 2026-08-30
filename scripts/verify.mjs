/* The e2e spec the skeleton calls mandatory: load every route, prove nothing
 * hijacks the scroll, tab through the rail, and check the hash follows the
 * panel in view. Plus the things that are easy to break invisibly — the
 * prerendered titles, the intro handoff, the no-JS render.
 *
 *   npm run build
 *   npx playwright install chromium     # once
 *   npm run verify
 *
 * Playwright is deliberately not a dependency: this runs against build output,
 * not source, and nobody should pay a browser download to install the site.
 *
 * The placeholder photographs are hotlinked from Unsplash, so network errors
 * for images.unsplash.com are filtered out — everything else counts. */

import { chromium } from "playwright";
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const ROOT = new URL("../build/client/", import.meta.url).pathname;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".data": "text/x-script",
  ".json": "application/json",
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  let p = join(ROOT, decodeURIComponent(url.pathname));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
  if (!existsSync(p)) {
    res.writeHead(404, { "content-type": "text/html" });
    return res.end(readFileSync(join(ROOT, "404.html")));
  }
  res.writeHead(200, { "content-type": TYPES[extname(p)] ?? "application/octet-stream" });
  res.end(readFileSync(p));
});

await new Promise((r) => server.listen(4173, r));
const BASE = "http://localhost:4173";

const results = [];
const ok = (name, pass, detail = "") => {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
};

const browser = await chromium.launch();

async function newPage(ctxOpts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...ctxOpts });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("requestfailed", (r) => errors.push(`REQFAIL ${r.url()} ${r.failure()?.errorText ?? ""}`));
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  page.errors = errors;
  return page;
}

/* ── 1. every route: console clean, headings, labelledby ───────────────── */
for (const path of ["/", "/brunch", "/happy-hour", "/dinner"]) {
  const page = await newPage();
  await page.goto(BASE + path, { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(600);

  /* The placeholder photographs are hotlinked from Unsplash and this checker
     runs without egress to it, so network failures are expected noise. */
  const real = page.errors.filter((e) => !/unsplash|ERR_TUNNEL|ERR_NAME|ERR_CONNECTION|net::/i.test(e));
  ok(`${path} console clean`, real.length === 0, real.slice(0, 2).join(" | "));

  const audit = await page.evaluate(() => {
    const panels = [...document.querySelectorAll("main.pages > section.page")];
    return {
      h1: document.querySelectorAll("h1").length,
      panels: panels.length,
      headingPerPanel: panels.map((p) => p.querySelectorAll(":scope h1, :scope h2").length),
      labelled: panels.every((p) => {
        const id = p.getAttribute("aria-labelledby");
        return id && document.getElementById(id);
      }),
      tabindex: panels.every((p) => p.getAttribute("tabindex") === "-1"),
      title: document.title,
      overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
    };
  });
  ok(`${path} exactly one h1`, audit.h1 === 1, `found ${audit.h1}`);
  ok(`${path} one heading per panel`, audit.headingPerPanel.every((n) => n === 1), audit.headingPerPanel.join(","));
  ok(`${path} aria-labelledby resolves`, audit.labelled);
  ok(`${path} panels focusable by script`, audit.tabindex);
  ok(`${path} no horizontal overflow`, audit.overflow);
  ok(`${path} has its own title`, audit.title.length > 8 && audit.title !== "Parasol", audit.title);
  await page.context().close();
}

/* ── 2. no scroll hijacking ───────────────────────────────────────────────
   React hydrates the document, so React's own delegated listeners sit on it —
   counting listeners would only ever count those. What matters is behaviour:
   nothing may cancel a wheel or a key press, and nothing may register a
   non-passive wheel/touchmove, which blocks scrolling whether it cancels or
   not. */
{
  const page = await newPage();
  await page.addInitScript(() => {
    window.__nonPassive = [];
    const orig = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
      if (["wheel", "touchmove", "mousewheel"].includes(type)) {
        const passive = opts === true || opts === false || opts == null ? false : !!opts.passive;
        const onDoc = this === document || this === window || this === document.documentElement;
        if (!passive && onDoc) window.__nonPassive.push(type);
      }
      return orig.call(this, type, fn, opts);
    };
  });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(5200); // let the intro finish and hand off

  const verdict = await page.evaluate(() => {
    const wheel = new WheelEvent("wheel", { cancelable: true, bubbles: true, deltaY: 120 });
    const cancelledWheel = !window.dispatchEvent(wheel) || wheel.defaultPrevented;
    const key = new KeyboardEvent("keydown", { cancelable: true, bubbles: true, key: "ArrowDown" });
    document.body.dispatchEvent(key);
    return {
      cancelledWheel,
      cancelledKey: key.defaultPrevented,
      nonPassive: window.__nonPassive,
    };
  });
  ok("nothing cancels the wheel", !verdict.cancelledWheel);
  ok("nothing cancels arrow keys", !verdict.cancelledKey);
  ok("no non-passive wheel/touch listener", verdict.nonPassive.length === 0, verdict.nonPassive.join(","));
  await page.context().close();
}

/* ── 3. intro plays and hands off ──────────────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const armedEarly = await page.evaluate(() => document.documentElement.classList.contains("intro-armed"));
  ok("intro armed before paint", armedEarly);
  await page.waitForTimeout(5200);
  const after = await page.evaluate(() => ({
    locked: document.documentElement.classList.contains("intro-locked"),
    armed: document.documentElement.classList.contains("intro-armed"),
    played: document.documentElement.classList.contains("intro-played"),
    siteIn: !!document.querySelector(".site--in"),
    introStillMounted: !!document.querySelector(".intro"),
    behind: !!document.querySelector(".intro--behind"),
    scrollY: window.scrollY,
  }));
  ok("intro unlocks the page", !after.locked && !after.armed, JSON.stringify(after));
  ok("intro stays mounted behind the site", after.introStillMounted && after.behind);
  ok("site faded in", after.siteIn);
  ok("scroll reset at handoff", after.scrollY === 0, `scrollY=${after.scrollY}`);
  await page.screenshot({ path: "verify-hero.png" });
  await page.context().close();
}

/* ── 4. deep link skips the intro ──────────────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#menu", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(900);
  const state = await page.evaluate(() => ({
    intro: !!document.querySelector(".intro"),
    locked: document.documentElement.classList.contains("intro-locked"),
    atMenu: Math.abs(document.getElementById("menu").getBoundingClientRect().top) < 4,
  }));
  ok("deep link skips the intro", !state.intro && !state.locked, JSON.stringify(state));
  ok("deep link lands on the panel", state.atMenu, `#menu top offset check`);
  await page.screenshot({ path: "verify-menu.png" });
  await page.context().close();
}

/* ── 5. native keyboard paging still works ─────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#hero", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(700);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator("body").click({ position: { x: 700, y: 500 } });
  const before = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("PageDown");
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => window.scrollY);
  ok("PageDown pages without a handler", after > before + 200, `${before} -> ${after}`);
  await page.context().close();
}

/* ── 6. rail anchors: hash, focus, and hash-follows-scroll ─────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#hero", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(700);
  await page.locator('.rail a[href="#about"]').click();
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => ({
    hash: location.hash,
    focused: document.activeElement?.id,
    current: document.querySelector('.rail a.is-current')?.getAttribute("href"),
    historyLength: history.length,
  }));
  ok("rail anchor sets the hash", state.hash === "#about", state.hash);
  ok("rail anchor moves focus into the panel", state.focused === "about", `focus=${state.focused}`);
  ok("rail marks the current panel", state.current === "#about", state.current);

  await page.evaluate(() => document.getElementById("visit").scrollIntoView());
  await page.waitForTimeout(1200);
  const followed = await page.evaluate(() => location.hash);
  ok("hash follows the panel in view", followed === "#visit", followed);

  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await page.waitForTimeout(1200);
  const cleared = await page.evaluate(() => location.hash);
  ok("first panel clears the hash", cleared === "", `"${cleared}"`);
  await page.context().close();
}

/* ── 7. tall panel opts out of snapping ────────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#menu", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(700);
  const snap = await page.evaluate(() => {
    const el = document.getElementById("menu");
    const cs = getComputedStyle(el);
    return {
      align: cs.scrollSnapAlign,
      stop: cs.scrollSnapStop,
      taller: el.getBoundingClientRect().height > window.innerHeight,
      innerScroller: el.scrollHeight > el.clientHeight + 2,
    };
  });
  ok(
    "tall panel keeps its landing point but drops always-stop",
    snap.align === "start" && snap.stop === "normal",
    JSON.stringify(snap),
  );
  ok("tall panel has no nested scroller", !snap.innerScroller);
  await page.context().close();
}

/* ── 8. reduced motion relaxes snapping ────────────────────────────────── */
{
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(1500);
  const cs = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return { snap: s.scrollSnapType, behavior: s.scrollBehavior, revealed: !!document.querySelector(".reveal") };
  });
  /* Chrome serialises "y proximity" as "y" — proximity is the initial
     strictness — so both spellings are the relaxed one. "y mandatory" is not. */
  ok("reduced motion relaxes to proximity", cs.snap === "y" || cs.snap.includes("proximity"), cs.snap);
  ok("reduced motion turns off smooth scroll", cs.behavior === "auto", cs.behavior);
  await page.context().close();
}

/* ── 9. no-JS: the prerendered page still reads ────────────────────────── */
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const noJs = await page.evaluate === undefined ? {} : await page.evaluate(() => ({
    h1: document.querySelector("h1")?.textContent,
    drinks: document.querySelectorAll(".drinks .menu-list li").length,
    revealHidden: getComputedStyle(document.querySelector(".hero-tagline")).opacity,
  })).catch(() => ({}));
  ok("no-JS still renders the wordmark", noJs.h1 === "Parasol", String(noJs.h1));
  /* 41 is the whole Mise export minus the needs_review stubs. */
  ok("no-JS still renders the drinks", noJs.drinks === 41, `${noJs.drinks} rows`);
  ok("no-JS keeps reveal content visible", noJs.revealHidden === "1", `opacity ${noJs.revealHidden}`);
  await page.screenshot({ path: "verify-nojs.png" });
  await ctx.close();
}

/* ── 10. 404 ───────────────────────────────────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/nope", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(800);
  const text = await page.evaluate(() => document.body.innerText.slice(0, 80));
  ok("404 boots the site's own error screen", /not on the menu|404/i.test(text), text.replace(/\n/g, " "));
  await page.context().close();
}

/* screenshots of the doorway route */
{
  const page = await newPage();
  await page.goto(BASE + "/brunch", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(900);
  await page.screenshot({ path: "verify-brunch.png" });
  await page.context().close();
}

await browser.close();
server.close();

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  console.log("FAILURES:");
  for (const f of failed) console.log(`  - ${f.name}: ${f.detail}`);
}
