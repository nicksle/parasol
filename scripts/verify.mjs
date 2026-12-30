/* The e2e spec the skeleton calls mandatory: load the site, prove nothing
 * hijacks the scroll, tab through the rail, check the hash follows the panel
 * in view, and open the menu sheet the way a customer would. Plus the things
 * that are easy to break invisibly — the prerendered title, the intro handoff,
 * and the no-JS render.
 *
 *   npm run build
 *   npx playwright install chromium     # once
 *   npm run verify
 *
 * Playwright is deliberately not a dependency: this runs against build output,
 * not source, and nobody should pay a browser download to install the site.
 *
 * The photographs are local now, so a network error is a real failure and is
 * no longer filtered out. The only thing this server does not serve is an
 * external host, and the site does not ask for one. */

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
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};

const PREFIX = (process.env.BASE_PATH ?? "/").replace(/\/$/, "");
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  /* Built for a sub-path, the site must work at that path and only there: a URL
     that forgot its base has to fail here, not on GitHub Pages. */
  const inside = url.pathname.startsWith(PREFIX + "/");
  let p = inside ? join(ROOT, decodeURIComponent(url.pathname.slice(PREFIX.length))) : join(ROOT, "outside-base");
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
  if (!existsSync(p)) {
    res.writeHead(404, { "content-type": "text/html" });
    return res.end(readFileSync(join(ROOT, "404.html")));
  }
  res.writeHead(200, { "content-type": TYPES[extname(p)] ?? "application/octet-stream" });
  res.end(readFileSync(p));
});

await new Promise((r) => server.listen(4173, r));
const BASE = "http://localhost:4173" + PREFIX;

const results = [];
const ok = (name, pass, detail = "") => {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
};

const browser = await chromium.launch(
  /* Point at a browser Playwright did not install, when there is one:
     CHROMIUM=/path/to/chrome npm run verify */
  process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {},
);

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

const PANELS = ["hero", "join-us", "about", "contact"];

/* ── 1. the route: console clean, headings, labelledby ─────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(600);
  ok("/ console and network clean", page.errors.length === 0, page.errors.slice(0, 2).join(" | "));

  const audit = await page.evaluate((ids) => {
    const panels = [...document.querySelectorAll("main.pages > section.page")];
    return {
      h1: document.querySelectorAll("h1").length,
      ids: panels.map((p) => p.id),
      headingPerPanel: panels.map((p) => p.querySelectorAll(":scope h1, :scope h2").length),
      labelled: panels.every((p) => {
        const id = p.getAttribute("aria-labelledby");
        return id && document.getElementById(id);
      }),
      tabindex: panels.every((p) => p.getAttribute("tabindex") === "-1"),
      title: document.title,
      overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      expected: ids,
    };
  }, PANELS);

  ok("four panels, in order", audit.ids.join(",") === PANELS.join(","), audit.ids.join(","));
  ok("exactly one h1", audit.h1 === 1, `found ${audit.h1}`);
  ok("one heading per panel", audit.headingPerPanel.every((n) => n === 1), audit.headingPerPanel.join(","));
  ok("aria-labelledby resolves", audit.labelled);
  ok("panels focusable by script", audit.tabindex);
  ok("no horizontal overflow at 1440", audit.overflow);
  ok("asks search engines to stay away until it replaces parasolsf.com", (await page.locator("meta[name=robots]").getAttribute("content")).includes("noindex"));
  ok("prerendered title", audit.title.length > 8 && audit.title !== "Parasol", audit.title);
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
    return { cancelledWheel, cancelledKey: key.defaultPrevented, nonPassive: window.__nonPassive };
  });
  ok("nothing cancels the wheel", !verdict.cancelledWheel);
  ok("nothing cancels arrow keys", !verdict.cancelledKey);
  ok("no non-passive wheel/touch listener", verdict.nonPassive.length === 0, verdict.nonPassive.join(","));
  await page.context().close();
}

/* ── 3. the snap container ────────────────────────────────────────────────
   Declared on html AND body. body carries overflow-x:hidden, which can make
   body the viewport scroller — at which point a declaration only on html
   applies to something that is not scrolling, and does nothing. */
{
  const page = await newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(5200);
  const snap = await page.evaluate(() => ({
    html: getComputedStyle(document.documentElement).scrollSnapType,
    body: getComputedStyle(document.body).scrollSnapType,
  }));
  ok("html snaps mandatory", snap.html.includes("mandatory"), snap.html);
  ok("body snaps mandatory too", snap.body.includes("mandatory"), snap.body);
  await page.context().close();
}

/* ── 4. intro plays and hands off ──────────────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const armedEarly = await page.evaluate(() => document.documentElement.classList.contains("intro-armed"));
  ok("intro armed before paint", armedEarly);
  await page.waitForTimeout(5200);
  const after = await page.evaluate(() => ({
    locked: document.documentElement.classList.contains("intro-locked"),
    armed: document.documentElement.classList.contains("intro-armed"),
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

/* ── 4b. the wordmark leaves with the hero ─────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(5200);
  const PIECES = { tagline: ".hero-tagline", reservations: ".hero-slot--tr", address: ".hero-slot--bl", offerings: ".hero-slot--bc", hours: ".hero-slot--br" };
  const at = () => page.evaluate((pieces) => {
    const read = (sel) => {
      const mv = document.querySelector(`${sel} .mv`), inn = mv.firstElementChild;
      const m = new DOMMatrix(getComputedStyle(mv).transform), n = new DOMMatrix(getComputedStyle(inn).transform);
      return { o: +getComputedStyle(mv).opacity * +getComputedStyle(inn).opacity, x: m.e + n.e, y: m.f + n.f };
    };
    return {
      word: document.querySelector(".intro-word").getStartPositionOfChar(0).matrixTransform(document.querySelector(".intro-word").getScreenCTM()).y,
      width: document.querySelector(".intro-word").getComputedTextLength(),
      photo: document.querySelector(".intro-backdrop").getBoundingClientRect().top,
      y: window.scrollY,
      pieces: Object.fromEntries(Object.entries(pieces).map(([k, v]) => [k, read(v)])),
    };
  }, PIECES);
  await page.waitForTimeout(2200);
  const a = await at();
  const rest = (s) => Object.entries(s.pieces).filter(([, p]) => p.o < 0.99 || Math.abs(p.x) > 0.5 || Math.abs(p.y) > 0.5).map(([k]) => k);
  ok("every hero piece has arrived", rest(a).length === 0, rest(a).join(","));
  const fits = await page.evaluate(() => {
    const w = document.querySelector(".intro-word").getBoundingClientRect();
    const v = document.querySelector(".ivy--front").getBoundingClientRect();
    return { ok: v.left <= w.left && v.right >= w.right - 1 && v.top < w.bottom && v.bottom > w.bottom, w: Math.round(w.width), v: Math.round(v.width) };
  });
  ok("ivy layer covers the wordmark", fits.ok, `ivy ${fits.v}px, word ${fits.w}px`);
  await page.evaluate(() => {
    document.documentElement.style.scrollSnapType = document.body.style.scrollSnapType = "none";
    window.scrollTo({ top: 300, behavior: "instant" });
  });
  await page.waitForTimeout(300);
  const b = await at();
  ok("wordmark leaves faster than the page", a.word - b.word > b.y + 10 && b.y === 300, `${Math.round(a.word - b.word)}px in ${b.y}px`);
  ok("lifting the letters does not re-set the word", Math.abs(a.width - b.width) < 0.2, `${a.width.toFixed(1)} -> ${b.width.toFixed(1)}`);
  const still = Object.entries(b.pieces).filter(([, p]) => p.o > 0.9 || Math.hypot(p.x, p.y) < 4).map(([k]) => k);
  ok("every hero piece moves as it leaves", still.length === 0, still.join(","));
  ok("photograph holds still", Math.abs(a.photo - b.photo) < 1);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(300);
  const c = await at();
  ok("scrolling back brings every piece home", rest(c).length === 0 && Math.abs(c.word - a.word) < 0.5, rest(c).join(","));
  await page.context().close();
}

/* ── 4c. day and night ─────────────────────────────────────────────────── */
{
  /* The clock is San Francisco's sun, whatever the visitor's own time zone. */
  const lightAt = async (iso, query = "", timezoneId = "Asia/Tokyo") => {
    const page = await newPage({ timezoneId });
    await page.clock.setFixedTime(new Date(iso));
    await page.goto(BASE + "/" + query, { waitUntil: "domcontentloaded" });
    const light = await page.evaluate(() => document.documentElement.dataset.light);
    await page.context().close();
    return light;
  };
  const got = [
    await lightAt("2026-12-29T16:30:00-08:00"), await lightAt("2026-12-29T17:30:00-08:00"),
    await lightAt("2026-06-21T20:00:00-07:00"), await lightAt("2026-06-21T21:00:00-07:00"),
    await lightAt("2026-06-21T05:00:00-07:00"), await lightAt("2026-12-29T23:00:00-08:00", "?light=day"),
  ].join(" ");
  ok("light follows the San Francisco sun", got === "day night day night night day", got);

  for (const light of ["day", "night"]) {
    const page = await newPage();
    await page.goto(BASE + "/?light=" + light, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".parasol path[d]", { state: "attached" });
    /* The canopy's panels hide the ribs behind them only while they are opaque
       and the intro behind them is the colour they are mixed from. */
    const intro = await page.evaluate(() => ({
      bg: getComputedStyle(document.querySelector(".intro")).backgroundColor,
      theme: document.querySelector("meta[name=theme-color]").content,
    }));
    const hex = "#" + intro.bg.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, "0")).join("");
    ok(`${light}: intro and browser bar share the field colour`, hex === intro.theme.toLowerCase(), `${hex} ${intro.theme}`);
    await page.waitForTimeout(5200);
    const photo = await page.evaluate(() => document.querySelector(".intro-backdrop").style.backgroundImage);
    ok(`${light}: its own photograph, no errors`, photo.includes(light === "day" ? "room-glasshouse-1067" : "dusk") && page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
    await page.context().close();
  }
}

/* ── 5. deep link skips the intro ──────────────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#about", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => ({
    intro: !!document.querySelector(".intro:not(.intro--behind)"),
    settled: !!document.querySelector(".intro--behind"),
    locked: document.documentElement.classList.contains("intro-locked"),
    atAbout: Math.abs(document.getElementById("about").getBoundingClientRect().top) < 4,
  }));
  ok("deep link skips the intro", !state.intro && !state.locked, JSON.stringify(state));
  ok("deep link lands on the panel", state.atAbout);
  ok("deep link still has the hero behind it", state.settled);
  await page.screenshot({ path: "verify-about.png" });
  await page.context().close();
}

/* ── 6. native keyboard paging still works ─────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#hero", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator("body").click({ position: { x: 700, y: 500 } });
  const before = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("PageDown");
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => window.scrollY);
  ok("PageDown pages without a handler", after > before + 200, `${before} -> ${after}`);
  await page.context().close();
}

/* ── 7. rail anchors: hash, focus, and hash-follows-scroll ─────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#hero", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(900);
  await page.locator('.rail a[href="#about"]').click();
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => ({
    hash: location.hash,
    focused: document.activeElement?.id,
    current: document.querySelector(".rail a.is-current")?.getAttribute("href"),
  }));
  ok("rail anchor sets the hash", state.hash === "#about", state.hash);
  ok("rail anchor moves focus into the panel", state.focused === "about", `focus=${state.focused}`);
  ok("rail marks the current panel", state.current === "#about", state.current);

  await page.evaluate(() => document.getElementById("join-us").scrollIntoView());
  await page.waitForTimeout(1200);
  const followed = await page.evaluate(() => location.hash);
  ok("hash follows the panel in view", followed === "#join-us", followed);

  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await page.waitForTimeout(1200);
  const cleared = await page.evaluate(() => location.hash);
  ok("first panel clears the hash", cleared === "", `"${cleared}"`);
  await page.context().close();
}

/* ── 8. the doorways open the menu sheet ───────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#join-us", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(1400);

  const plates = await page.evaluate(() => ({
    doors: document.querySelectorAll(".door").length,
    shots: document.querySelectorAll(".plate-shot img").length,
    decoded: [...document.querySelectorAll(".plate-shot img")].every((i) => i.naturalWidth > 0),
    served: [...document.querySelectorAll(".plate-shot img")].map((i) =>
      i.currentSrc.split("/").pop(),
    ),
  }));
  ok("three doorways", plates.doors === 3, String(plates.doors));
  ok("every doorway plate decoded", plates.shots === 3 && plates.decoded, plates.served.join(" "));
  ok(
    "plates served as webp, not the jpg fallback",
    plates.served.every((s) => s.endsWith(".webp")),
    plates.served.join(" "),
  );

  const where = await page.evaluate(() => window.scrollY);
  /* Record the card's top edge every frame, so "it slides" is measured rather
     than assumed: a card that merely appears has no positions in between. */
  const track = (ms) =>
    page.evaluate((ms) => {
      window.__card = [];
      const t0 = performance.now();
      const tick = () => {
        const p = document.querySelector(".sheet-panel");
        if (p) window.__card.push(Math.round(p.getBoundingClientRect().top));
        if (performance.now() - t0 < ms) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, ms);
  const between = (tops, rest) => new Set(tops.filter((t) => t > rest + 20 && t < 880)).size;

  await track(1100);
  await page.locator(".door").first().locator(".door-go").click();
  await page.waitForTimeout(1200);
  const rise = await page.evaluate(() => window.__card);
  const rest = rise.at(-1);
  ok("the menu rises from the bottom edge", rise[0] > 700 && between(rise, rest) >= 4 && rest < 160, `${rise[0]} -> ${rest}, ${between(rise, rest)} steps`);
  ok("no grabber on the menu", (await page.locator(".sheet-grip").count()) === 0);

  const open = await page.evaluate(() => ({
    hash: location.hash,
    visible: !!document.querySelector(".sheet--in"),
    dialog: document.querySelector(".sheet-panel")?.getAttribute("aria-label"),
    inert: document.querySelector(".site")?.hasAttribute("inert"),
    tabs: [...document.querySelectorAll(".sheet-tab")].map((t) => t.textContent),
    dishes: document.querySelectorAll(".sheet-group li").length,
    /* serviceNote is written for staff and must never reach a public page. */
    leaked: /people always assume|for staff/i.test(document.body.innerText),
  }));
  ok("doorway opens the sheet", open.visible && open.hash === "#menu/brunch", open.hash);
  ok("sheet is a labelled dialog", /menu$/i.test(open.dialog ?? ""), String(open.dialog));
  ok("site goes inert underneath", open.inert === true);
  ok("switcher lists every menu the feed publishes", open.tabs.length >= 3, open.tabs.join(" · "));
  ok("dishes rendered", open.dishes > 10, `${open.dishes} lines`);
  ok("no staff-facing service note on the page", !open.leaked);
  ok("the menu ends at its last dish", (await page.getByText(/live from the kitchen|sample export|esc to close/i).count()) === 0);
  ok(
    "the live feed was fetched",
    await page.evaluate(() => performance.getEntriesByType("resource").some((r) => r.name.endsWith("/menu.json") && r.responseStatus === 200)),
  );

  ok("the raw-food advisory is on the menu", (await page.locator(".sheet-notes").textContent()).includes("undercooked"));
  ok("no placeholder on a public build", process.env.VITE_PLACEHOLDERS === "1" || (await page.locator("[data-placeholder]").count()) === 0);

  if (await page.locator(".sheet-group li[data-photo]").count()) {
    /* a dish with a picture pops it out in the margin; moving off puts it away */
    await page.mouse.move(5, 5);
    const photo = () =>
      page.evaluate(() => {
        const pop = document.querySelector(".dish-pop--on");
        if (!pop) return null;
        const b = pop.getBoundingClientRect();
        const col = document.querySelector(".sheet-group li").getBoundingClientRect();
        const img = pop.querySelector(".dish-now");
        return { clear: b.left > col.right, inside: b.right <= innerWidth && b.bottom <= innerHeight, loaded: img.naturalWidth > 0, y: b.top };
      });
    await page.locator(".sheet-group li").nth(0).hover();
    await page.waitForTimeout(500);
    const one = await photo();
    await page.locator(".sheet-group li").nth(1).hover();
    await page.waitForTimeout(700);
    const two = await photo();
    ok("hovering a dish pops out its picture, clear of the text", !!one && one.clear && one.inside && one.loaded, JSON.stringify(one));
    ok("the picture follows to the next dish", !!two && two.y > one.y + 20 && two.inside, `${one?.y} -> ${two?.y}`);
    await page.locator(".sheet-name").hover();
    await page.waitForTimeout(400);
    ok("and goes when you leave the list", (await photo()) === null);
  }

  const head = await page.evaluate(() => {
    const box = (q) => document.querySelector(q).getBoundingClientRect();
    return {
      gap: box(".sheet-name").top - box(".sheet-bar").bottom,
      under: box(".sheet-when").top - box(".sheet-name").bottom,
      stacked: box(".sheet-when").top > box(".sheet-name").bottom && box(".sheet-group").top > box(".sheet-when").bottom,
    };
  });
  const side = await page.evaluate(() => {
    const g = document.querySelector(".sheet-group");
    const base = (el) => { const m = el.appendChild(document.createElement("span")); m.style.display = "inline-block"; const y = m.getBoundingClientRect().bottom; m.remove(); return y; };
    return {
      beside: g.querySelector("h3").getBoundingClientRect().right <= g.querySelector("ul").getBoundingClientRect().left,
      off: base(g.querySelector("h3")) - base(g.querySelector(".sheet-dish")),
    };
  });
  ok("section names sit beside their first dish", side.beside && Math.abs(side.off) < 1.5, `baseline off by ${side.off.toFixed(1)}`);
  ok("title, hours, then the dishes", head.stacked);
  ok("32px over the title, 24px under it", Math.abs(head.gap - 32) < 1 && Math.abs(head.under - 24) < 1, `${head.gap} ${head.under}`);

  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(500);
  const swapped = await page.evaluate(() => location.hash);
  ok("arrow key swaps menus", swapped === "#menu/dinner", swapped);
  await page.screenshot({ path: "verify-sheet.png" });

  const histBefore = await page.evaluate(() => history.length);
  await track(800);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1000);
  const fall = await page.evaluate(() => window.__card);
  ok("the menu slides back down", between(fall, rest) >= 4 && fall.at(-1) > 700, `${fall[0]} -> ${fall.at(-1)}, ${between(fall, rest)} steps`);
  ok("and is gone afterwards", (await page.locator(".sheet-panel").count()) === 0);
  const closed = await page.evaluate(() => ({
    hash: location.hash,
    visible: !!document.querySelector(".sheet--in"),
    inert: document.querySelector(".site")?.hasAttribute("inert"),
    scrollY: window.scrollY,
  }));
  ok("Escape closes the sheet", !closed.visible, closed.hash);
  ok("swapping did not stack history", histBefore <= 3, `history.length=${histBefore}`);
  ok("site is reachable again", closed.inert === false);
  ok(
    "closing keeps your place on the page",
    Math.abs(closed.scrollY - where) < 8,
    `${where} -> ${closed.scrollY}`,
  );
  await page.context().close();
}

/* ── 9. the carousel ───────────────────────────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#about", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(1600);
  const mosaic = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll(".mos-cycle:first-child .mos-t")];
    const imgs = tiles.map((t) => t.querySelector("img"));
    return {
      tiles: tiles.length,
      copies: document.querySelectorAll(".mos-cycle").length,
      decoded: imgs.every((i) => i && i.naturalWidth > 0),
      /* Frame and picture must be the same shape, or "contain" letterboxes. */
      ratioMatch: tiles.every((t, i) => {
        const box = t.getBoundingClientRect();
        const img = imgs[i];
        return Math.abs(box.width / box.height - img.naturalWidth / img.naturalHeight) < 0.02;
      }),
      /* Nothing may sit in the band the sentence occupies. */
      corridor: (() => {
        const line = document.querySelector(".about-line").getBoundingClientRect();
        return tiles.every((t) => {
          const b = t.getBoundingClientRect();
          return b.bottom <= line.top + 2 || b.top >= line.bottom - 2;
        });
      })(),
      widest: Math.max(...imgs.map((i) => Number(i.currentSrc.match(/-(\d+)\.\w+$/)?.[1] ?? 0))),
      overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
    };
  });
  ok("eight tiles, rendered twice", mosaic.tiles === 8 && mosaic.copies === 2, `${mosaic.tiles}x${mosaic.copies}`);
  ok("every tile decoded a photograph", mosaic.decoded);
  ok("frames match their photographs' ratios", mosaic.ratioMatch);
  ok("the text corridor is clear", mosaic.corridor);
  ok("tiles served small, not full size", mosaic.widest <= 800, `widest ${mosaic.widest}px`);
  ok("carousel does not widen the page", mosaic.overflow);
  await page.screenshot({ path: "verify-room.png" });

  /* The way into the gallery: one tile grows into the first photograph, and
     goes back to being that tile. */
  const card = () => page.evaluate(() => { const b = document.querySelector(".gal-card img").getBoundingClientRect(); return [b.left, b.top, b.width].map(Math.round); });
  const nearly = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 3);
  await page.locator(".about-open").click();
  const born = await page.evaluate(() => {
    const t = document.querySelector('.mos-t[style*="hidden"]').getBoundingClientRect();
    const b = document.querySelector(".mosaic").getBoundingClientRect();
    return [t.left - b.left, t.top, t.width].map(Math.round);
  });
  await page.waitForTimeout(1500);
  const gallery = await page.evaluate(() => ({
    line: document.querySelector(".about-line").getBoundingClientRect().right,
    cards: document.querySelectorAll(".gal-card").length,
    focus: document.activeElement.className,
    wide: document.documentElement.scrollWidth <= innerWidth,
    fits: document.querySelector(".gal-card figcaption").getBoundingClientRect().bottom < innerHeight,
  }));
  ok("the room opens and the sentence has left", gallery.line < 0 && gallery.cards === 8 && gallery.wide && gallery.fits, JSON.stringify(gallery));
  ok("focus moves to Back", gallery.focus.includes("gal-back"));
  const rest = await card();
  await page.locator(".gal-step").last().click();
  await page.waitForTimeout(900);
  const count = await page.locator(".gal-count").textContent();
  ok("the next arrow swipes on one", count.startsWith("2"), count);
  await page.mouse.move(900, 450); await page.mouse.down(); await page.mouse.move(400, 450, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(1200);
  const dragged = await page.locator(".gal-count").textContent();
  ok("dragging with a mouse swipes too", dragged.startsWith("3"), dragged);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1210);
  const home = await card();
  ok("closing shrinks it back into its tile", nearly(home, born) && rest[2] > born[2], `${born} -> ${rest} -> ${home}`);
  await page.waitForTimeout(300);
  ok("and the room is as it was", await page.evaluate(() => document.querySelector(".room").className === "room" && !document.querySelector('.mos-t[style*="hidden"]') && document.activeElement.className.includes("about-open")));
  await page.context().close();
}

/* ── 9b. contact, and the footer under it ──────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/#contact", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(1600);
  const contact = await page.evaluate(() => ({
    top: Math.round(document.querySelector("#contact").getBoundingClientRect().top),
    fits: document.querySelector("#contact").offsetHeight <= innerHeight,
    links: [...document.querySelectorAll("#contact a, .footer a, .hero-slot[href]")].map((a) => a.href),
    away: [...document.querySelectorAll("a[href^=http]")].every((a) => a.target === "_blank" && a.rel.includes("noopener")),
  }));
  ok("contact is a panel that fits the screen", contact.top === 0 && contact.fits, JSON.stringify(contact.top));
  ok("reservations, email and directions are real links",
    ["opentable.com/r/parasol", "mailto:hello@parasolsf.com", "google.com/maps"].every((w) => contact.links.some((l) => l.includes(w))));
  ok("links off the site open beside it", contact.away);

  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(3800);
  const foot = await page.evaluate(() => {
    const f = document.querySelector(".footer").getBoundingClientRect();
    const cv = document.querySelector(".footer .ivy--front");
    const px = cv.width ? cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data : [];
    let ink = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 40) ink++;
    const w = document.querySelector(".footer .intro-word").getBoundingClientRect();
    return { bottom: Math.round(f.bottom - innerHeight), ink, inside: w.left >= f.left && w.right <= f.right };
  });
  ok("one scroll on from contact rests on the footer", foot.bottom === 0, String(foot.bottom));
  ok("its wordmark fits and grows ivy by itself", foot.inside && foot.ink > 500, `${foot.ink} px of leaf`);
  const y = await page.evaluate(() => scrollY);
  await page.locator(".footer button", { hasText: "Dinner" }).click();
  await page.waitForTimeout(1200);
  ok("a menu opens from the footer", (await page.evaluate(() => location.hash)) === "#menu/dinner");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1200);
  ok("and closing it leaves you there", Math.abs((await page.evaluate(() => scrollY)) - y) < 8);
  ok("no errors down here", page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
  await page.context().close();
}

/* ── 9c. on a phone the ivy runs along the name by itself ──────────────── */
{
  const page = await newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  /* leaf pixels in each seventh of the word, left to right */
  const sevenths = () => page.evaluate(() => {
    const cv = document.querySelector(".intro .ivy--front");
    const out = Array(7).fill(0);
    if (!cv?.width) return out;
    const px = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
    for (let i = 3, n = 0; i < px.length; i += 4, n++) if (px[i] > 40) out[Math.floor(((n % cv.width) / cv.width) * 7)]++;
    return out;
  });
  let mid = [];
  for (let i = 0; i < 120 && !(mid[1] > 40); i++) { await page.waitForTimeout(100); mid = await sevenths(); }
  await page.waitForTimeout(2700);
  const end = await sevenths();
  ok("ivy starts at the first letter", mid[0] > 40 && mid[6] < 20, mid.join(" "));
  ok("and reaches the last, untouched", end.every((n) => n > 40), end.join(" "));
  let going = end;
  for (let i = 0; i < 80 && going[0] > end[0] / 4; i++) { await page.waitForTimeout(100); going = await sevenths(); }
  ok("it leaves in the same order", going[0] < end[0] / 4 && going[6] > end[6] / 2, going.join(" "));
  await page.waitForTimeout(4200);
  ok("and is gone", (await sevenths()).every((n) => n === 0));
  const frames = await page.evaluate(() => new Promise((done) => {
    let n = 0;
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = (f) => { n++; return raf(f); };
    setTimeout(() => { window.requestAnimationFrame = raf; done(n); }, 1000);
  }));
  ok("then stops drawing", frames <= 2, `${frames} frames in a second`);
  await page.evaluate(() => scrollTo({ top: innerHeight, behavior: "instant" }));
  await page.waitForTimeout(700);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(3600);
  ok("and runs again when you come back up", (await sevenths()).every((n) => n > 40));
  await page.context().close();
}

/* ── 10. reduced motion paginates, it just does not glide ──────────────────
   This used to relax to `proximity`, which is what made the site scroll
   through three panels in one swipe for anyone with Reduce Motion on. Reduce
   Motion means do not ANIMATE; it does not mean do not paginate. */
{
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(5200);
  const cs = await page.evaluate(() => {
    const html = getComputedStyle(document.documentElement);
    return {
      snap: html.scrollSnapType,
      behavior: html.scrollBehavior,
      track: getComputedStyle(document.querySelector(".mos-track")).animationName,
    };
  });
  ok("reduced motion keeps the snap mandatory", cs.snap.includes("mandatory"), cs.snap);
  ok("reduced motion turns off smooth scroll", cs.behavior === "auto", cs.behavior);
  ok("reduced motion stops the carousel", cs.track === "none", cs.track);
  await page.evaluate(() => { location.hash = "#menu/dinner"; });
  await page.waitForTimeout(150);
  const top = await page.evaluate(() => document.querySelector(".sheet-panel")?.getBoundingClientRect().top ?? -1);
  ok("reduced motion opens the menu in place", top > 0 && top < 160, String(top));
  await page.context().close();
}

/* ── 11. a phone ───────────────────────────────────────────────────────── */
{
  const page = await newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto(BASE + "/#join-us", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(1400);
  const small = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
    joinH: Math.round(document.getElementById("join-us").getBoundingClientRect().height),
    vh: window.innerHeight,
    joinFits: document.getElementById("join-us").getBoundingClientRect().height <= window.innerHeight + 2,
    served: [...document.querySelectorAll(".mos-t img")]
      .map((i) => Number(i.currentSrc.match(/-(\d+)\.\w+$/)?.[1] ?? 0))
      .reduce((a, b) => Math.max(a, b), 0),
  }));
  ok("no horizontal overflow at 390", small.overflow);
  ok("Join us clears one viewport at 390", small.joinFits, `${small.joinH} in ${small.vh}`);
  ok("phone gets the small derivatives", small.served <= 800, `widest ${small.served}px`);
  await page.screenshot({ path: "verify-phone.png", fullPage: false });
  await page.context().close();
}

/* ── 11b. a short phone does not trap you ──────────────────────────────────
   An SE cannot fit three doorways and a photograph in one screen however
   tight the paddings get. What it must not do is keep the panel at
   `scroll-snap-stop: always` while it overflows — that is a snap point you can
   neither read to the bottom of nor flick past. */
{
  const page = await newPage({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  await page.goto(BASE + "/#join-us", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(1400);
  const short = await page.evaluate(() => {
    const el = document.getElementById("join-us");
    const cs = getComputedStyle(el);
    return {
      taller: el.getBoundingClientRect().height > window.innerHeight,
      stop: cs.scrollSnapStop,
      align: cs.scrollSnapAlign,
      justify: cs.justifyContent,
      /* nothing may be pushed off the TOP, where there is no way back to it */
      topReachable: el.querySelector(".eyebrow").getBoundingClientRect().top >= el.getBoundingClientRect().top - 1,
    };
  });
  ok("short screen drops always-stop", !short.taller || short.stop === "normal", JSON.stringify(short));
  ok("short screen keeps its landing point", short.align === "start", short.align);
  /* newer Chrome reports flex-start back as flow-start; they are the same */
  ok("short screen stacks from the top", ["flex-start", "flow-start"].includes(short.justify), short.justify);
  ok("nothing overflows above the panel", short.topReachable);
  await page.context().close();
}

/* ── 12. no-JS: the prerendered page still reads ───────────────────────── */
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const noJs = await page.evaluate(() => ({
    h1: document.querySelector("h1")?.textContent,
    doors: document.querySelectorAll(".door-name").length,
    line: document.querySelector(".about-line")?.textContent,
    revealed: getComputedStyle(document.querySelector(".hero-tagline")).opacity,
    turn: getComputedStyle(document.querySelector(".about-turn")).clipPath,
  })).catch(() => ({}));
  ok("no-JS still renders the wordmark", noJs.h1 === "Parasol", String(noJs.h1));
  ok("no-JS still renders the three doorways", noJs.doors === 3, `${noJs.doors}`);
  ok("no-JS still renders the line", /revitalized/.test(noJs.line ?? ""), String(noJs.line));
  ok("no-JS keeps reveal content visible", noJs.revealed === "1", `opacity ${noJs.revealed}`);
  ok("no-JS does not clip the italic away", noJs.turn === "none", String(noJs.turn));
  await page.screenshot({ path: "verify-nojs.png" });
  await ctx.close();
}

/* ── 13. 404 ───────────────────────────────────────────────────────────── */
{
  const page = await newPage();
  await page.goto(BASE + "/nope", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(900);
  const text = await page.evaluate(() => document.body.innerText.slice(0, 80));
  ok("404 boots the site's own error screen", /not on the menu|404/i.test(text), text.replace(/\n/g, " "));
  await page.context().close();
}

await browser.close();
server.close();

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) {
  console.log(failed.map((f) => `  FAIL  ${f.name}  ${f.detail}`).join("\n"));
  process.exit(1);
}
