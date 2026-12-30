import { useEffect, useRef, useState } from "react";

/* Everything the pager needs that CSS cannot do — and nothing else.
 *
 * There is no wheel handler, no touch handler and no key handler anywhere in
 * this file, and there must not be one. Native scrolling already paginates a
 * mandatory-snap container, including with the keyboard: arrows, space, Page
 * Up/Down, Home and End all work, and they work inside a focused <textarea>
 * or a scrollable child too, which a document-level handler cannot manage.
 * See docs/vertical-pager-skeleton.md — "The snapping is deliberately boring". */

/** Which panel is on screen, and the URL hash following it.
 *
 * `enabled` is switched off while the menu sheet is open. The sheet owns the
 * hash then (#menu/dinner — see hooks/useMenuRoute.ts), and an observer still
 * running underneath would overwrite it with whichever panel happens to be
 * behind the scrim. The site is inert and not scrolling at that point, so
 * there is nothing to observe either. */
export function useActivePanel(ids: string[], enabled = true): string {
  const [active, setActive] = useState(() => ids[0] ?? "");
  const currentRef = useRef(active);

  useEffect(() => {
    if (!enabled || ids.length === 0) return;

    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const first = ids[0];
    const ratios = new Map<string, number>();

    /* Most-visible wins rather than "first to cross 0.55". A tall panel never
       fills the viewport, so a fixed threshold would skip it entirely. */
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.intersectionRatio);
        }

        let best = "";
        let bestRatio = 0;
        for (const id of ids) {
          const ratio = ratios.get(id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = id;
          }
        }
        if (!best || best === currentRef.current) return;

        currentRef.current = best;
        setActive(best);

        /* replaceState, never pushState: a pager that pushes history turns the
           back button into "scroll up one panel", and thirty panels later the
           visitor cannot get back to where they came from. The first panel
           clears the hash instead of writing #hero, so the canonical URL of
           the top of the page is the page. */
        const url = new URL(window.location.href);
        url.hash = best === first ? "" : `#${best}`;
        window.history.replaceState(
          window.history.state,
          "",
          `${url.pathname}${url.search}${url.hash}`,
        );
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );

    for (const el of els) io.observe(el);
    return () => io.disconnect();
  }, [enabled, ids.join("|")]);

  return active;
}

/** Fades elements in as their panel arrives. */
export function useReveal(enabled = true): void {
  useEffect(() => {
    if (!enabled) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle("show", entry.isIntersecting);
        }
      },
      { threshold: 0.25 },
    );
    for (const el of document.querySelectorAll(".reveal")) io.observe(el);
    return () => io.disconnect();
  }, [enabled]);
}

/* Smooth scrolling is switched on only after the first paint.
 *
 * The HTML is prerendered, so a visitor arriving at /#menu has that element on
 * the page before hydration and the browser jumps straight to it. If the
 * stylesheet already said `scroll-behavior: smooth`, that jump would animate
 * from the top of a six-panel page instead — a second and a half of scenery
 * nobody asked for. */
export function useSmoothAfterLoad(): void {
  useEffect(() => {
    const id = window.requestAnimationFrame(() =>
      document.documentElement.classList.add("is-ready"),
    );
    return () => window.cancelAnimationFrame(id);
  }, []);
}
