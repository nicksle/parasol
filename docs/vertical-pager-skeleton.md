# Vertical pager skeleton

Base template for vertically paginated sites: full-height panels that snap into
place as the visitor scrolls, each with its own anchor.

```bash
npm install
npm run dev
```

## Decide this first: does the site need to be found?

This template prerenders by default. **Do not turn that off without answering
this question out loud**, because it is expensive to reverse once the content
layer has grown around it.

A client-rendered SPA serves one static `index.html` to everything that isn't a
browser running your JS. Crawlers, link unfurlers, iMessage, Slack, WhatsApp,
Instagram DMs and every preview card anywhere see that shell — not your titles,
not your descriptions, not your images.

| If the site is | Then |
| --- | --- |
| Anything the public should find, or anything whose link gets pasted to a human — restaurants, studios, portfolios, campaigns, events | **Prerender.** Non-negotiable. |
| Internal tooling, dashboards, anything behind auth | SPA mode is fine. Set `ssr: false` and drop the `prerender` list. |

Prerendering here means React Router framework mode with `ssr: false` and a
`prerender` list: every route is rendered to real HTML at build time, and the
output is still a folder of static files you can put on GitHub Pages, S3, or
any CDN. There is no server. The cost is a router you would probably have
wanted anyway; the payoff is per-route `<title>`, description and OG tags.

**One panel is not one page.** A pager's panels are anchors within a route.
Give a section its own route when it has its own title, its own description,
and its own reason to be linked to — that is the unit prerendering rewards.

## Stack

Vite, React, React Router in framework mode, TypeScript strict.

Re-pin versions when you copy this; the last install here resolved React 19.2.8,
React Router 8.3.1, Vite 7.3.6. React Router 8 is ESM-only and wants Node 22.22+.

**The router is not optional here, but its weight is.** A single-route site pays
for framework mode only in prerendering; there is no client-side navigation to
speak of, and `routeDiscovery: { mode: "initial" }` keeps it from shipping a
manifest fetch it will never use.

## Starting a new site

1. Copy this directory and re-pin the dependency versions.
2. Replace the palette and the type stacks in `app/styles/tokens.css`. Leave the
   scale token *names* alone so components keep working.
3. Write the pages in `app/content/pages/` and register them in
   `app/content/source.ts`.
4. List every route in `react-router.config.ts` under `prerender`.

Most sites should need no other changes.

## How it is put together

```
app/
  content/          The whole site as typed data
    types.ts        The content contract
    source.ts       The only seam to a content backend
    pages/          Sample pages
  components/
    VerticalPager   Snapping, anchor sync, focus
    PagerNav        Panel rail
    SectionRenderer Section type -> component
    sections/       One component per section type
  routes/           One file per prerendered route
  root.tsx          Document shell and default meta
  routes.ts         Route table
  hooks/
  styles/           Tokens and base
react-router.config.ts
```

### Content is data, not markup

A page is a list of typed sections. Section components read the `Section` union
and nothing else. `getPage()` in `source.ts` is already async, so moving to a
CMS, API, or markdown pipeline means rewriting one function and validating the
response at that boundary — no component changes.

Because the build prerenders, `getPage()` runs at build time. A content backend
that is reachable from CI becomes a static site for free; one that is not has to
be exported to a file first. Decide which of those you have before you wire it.

### Adding a section type

Add a variant to the `Section` union in `types.ts`, then add a case to
`SectionRenderer`. The `never` branch turns anything unhandled into a type
error.

## The snapping is deliberately boring

Snapping lives on the document root via a class, not on a nested scroll
container. **No wheel, touch, or key handlers are installed.**

Native scrolling already paginates a snap container correctly, and hijacking it
is the single most common way these sites become unusable — it breaks trackpad
momentum, find-in-page, and screen reader navigation.

This includes the keyboard. Arrows, space, Page Up/Down, Home and End already
page a mandatory-snap container, and a handler that calls `preventDefault` on
them is re-implementing the browser badly: it inherits none of the browser's
handling of focused elements, scrollable children, or text selection, and it
silently breaks the moment a panel contains a `<textarea>` or its own scroll
region. If a panel needs a key binding, scope the listener to that panel, never
to the document.

Other rules the pager keeps:

- Panels use `min-height`, never `height`, so content still reflows at 200% zoom.
- Panel height is `100svh`, not `100vh` or `100dvh`. `vh` leaves a panel taller
  than the visible area while a mobile URL bar is showing, so its bottom sits
  under the chrome; `dvh` changes as that bar hides and shows, which resizes
  every panel mid-scroll and fights the snap. `svh` is the one that holds still.
- **A panel taller than the viewport keeps its snap position and drops
  `scroll-snap-stop: always`.** `always` forces the scroller to stop at every
  snap point it passes, which turns an over-tall panel into somewhere a visitor
  can neither flick past nor read through comfortably. `normal` lets a flick
  carry through it.

  Do not reach for `scroll-snap-align: none` here, which is the obvious-looking
  fix and is wrong: it removes the panel's only landing point, so a link to
  `/#that-panel` scrolls there and is immediately pulled back to whichever
  neighbouring panel still has one. Verified the hard way — see the deep-link
  check in the e2e spec.
- The URL hash follows the panel in view; loading a hash jumps without animation.
- `prefers-reduced-motion` relaxes snapping from mandatory to proximity and
  turns off smooth scrolling.
- The panel rail moves focus, so keyboard users land where mouse users look.
- Every panel has exactly one heading, wired to `aria-labelledby`.

### If the site opens with an intro animation

An intro that covers the screen and a snap container underneath it will fight
unless three things are true:

1. **Scroll is locked while the intro runs** — `overflow: hidden` on both `html`
   and `body`, via a class the app toggles. A snap container that scrolls behind
   a cover comes back on the wrong panel.
2. **The scroll position is reset explicitly at handoff**, before the lock lifts.
   Browsers restore scroll on reload, and restoring into a mandatory-snap
   container that just changed height lands somewhere arbitrary.
3. **A deep link skips the intro entirely.** Someone arriving at `/#menu` asked
   for the menu, not the overture. Check the hash on mount; if there is one, go
   straight to the final frame.

`prefers-reduced-motion` gets the final frame held briefly, never the sequence.
And because the HTML is prerendered, the intro must not be the only thing that
renders the page's real content — a cover layer is fine, a client-only content
gate is not, or you have thrown away the prerendering you just paid for.

## Budgets

Enforce these in CI.

| Metric | Budget |
| --- | --- |
| JS: framework, gzipped | 110 kB |
| JS: application, gzipped | 25 kB |
| JS: on demand (the ivy), gzipped | 10 kB |
| CSS, gzipped | 20 kB |
| **Images, per panel** | **200 kB, and one LCP-eligible image per route** |
| **Video, per panel** | **2.5 MB, poster required, `preload="none"`** |
| **Total page weight, first panel** | **600 kB** |
| LCP | under 2.5s on 4G |
| CLS | under 0.1 |
| Accessibility | WCAG 2.2 AA, axe clean |

**Two JS budgets, not one.** React, React DOM and the router are a fixed cost —
about 97 kB gzipped, measured on a real build of this skeleton — and it bought
prerendering. Policing JS as a single number lets that floor hide the ten or
twenty kilobytes of application code that are the only part anyone can change:
a 120 kB total budget against a 97 kB floor has 23 kB of slack and reads as
comfortable, right up to the day someone adds a date library and it is gone.
Split, the application budget bites on the first unnecessary dependency, and
raising the framework budget requires saying out loud that the framework grew.

Enforce them on the built output, in `postbuild`, so a blown budget fails the
build rather than turning up in a Lighthouse run three weeks later.

**JS was never the risk on these sites; media is.** A full-bleed photograph per
panel is the entire point of the format and also the thing that blows LCP. So:

- Every panel image ships as AVIF with a WebP fallback, at 2–3 widths via
  `srcset`, with `width`/`height` attributes set — that last one is most of your
  CLS budget.
- The first panel's image is `fetchpriority="high"` and never lazy. Every other
  panel's is `loading="lazy"`.
- Background video never autoplays on first paint and never on a metered or
  reduced-motion connection. Poster first, then load.
- Panels below the fold do not decode their media until they are near. If a
  panel is doing its own reveal-on-enter observer anyway, hang the media load on
  the same one.

## Toolchain

These are org-wide calls, made once here so sites do not each answer them
differently. Change them for a project only with a reason worth writing down.

| Concern | Choice | Why |
| --- | --- | --- |
| Lint | ESLint, flat config, `typescript-eslint` + `jsx-a11y` | `jsx-a11y` is load-bearing on this template — most of its rules are accessibility rules |
| Format | Prettier, no arguments | Not worth a discussion per repo |
| Unit tests | Vitest + Testing Library | Same Vite pipeline; no second transform to configure |
| E2E | Playwright | One spec is mandatory: load each route, tab through the rail, assert the hash follows the panel |
| Analytics | Cookieless, self-serve (Plausible or equivalent) | No cookie banner. A consent modal over a snap container is its own bug |
| Errors | Sentry, browser SDK only | There is no server to instrument |
| CI | GitHub Actions: typecheck, lint, unit, build, budgets, axe on the prerendered HTML | The budget table above is only real if something fails on it |

The axe pass runs against the prerendered HTML, not a dev server. That is the
artifact visitors actually receive.
