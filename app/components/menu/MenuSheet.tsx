import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Feed } from "~/content/feed";
import DishPhotos from "./DishPhotos";
import type { MenuRoute } from "~/hooks/useMenuRoute";

/* The menu, rendered OVER the Join us panel rather than replacing it.
 *
 * A menu is a detail view of the panel that launched it. A sheet that stops
 * short of the top leaves a band of that panel visible behind the scrim, which
 * says "more about this"; a full-bleed page that slides in says "you have
 * left". It also keeps the site on one axis — this is a vertical pager, and a
 * panel flying in from the right introduced a second axis nothing else used.
 *
 * Mounted as a SIBLING of .site, not a child, so .site can be made inert
 * underneath it and keep its scroll position for the close.
 *
 * THE PAGE UNDERNEATH IS NEVER TRANSFORMED — only the card is — and that is
 * load-bearing: a transformed ancestor becomes the containing block for its position:fixed descendants, so
 * the previous version's `translateX` on .site snapped the fixed nav and rail
 * to the top of the document the instant it landed. */
/* Walk the switcher by `step` places, wrapping. Returns undefined rather than
   an index when there is nowhere to go — `noUncheckedIndexedAccess` is on, and
   the honest answer to "what is next when the list is empty" is nothing. */
function neighbour(order: string[], key: string | null, step: number): string | undefined {
  if (order.length === 0 || key === null) return undefined;
  const i = order.indexOf(key);
  if (i < 0) return undefined;
  return order[(i + step + order.length) % order.length];
}

/* How long the card stays mounted after closing, so it can slide away. A shade
   longer than the closing transition in menu.css; keep the two in step. */
const LEAVE_MS = 460;

export default function MenuSheet({ feed, route }: { feed: Feed; route: MenuRoute }) {
  const { key, close, swap } = route;
  const order = feed.order;

  /* `key` is what the URL asks for; `shown` is what is on screen, and it
     outlives `key` by one closing animation. Without it the card is removed
     the instant the hash clears and there is nothing left to slide away. */
  const [shown, setShown] = useState(key);
  const [swapped, setSwapped] = useState(false);
  if (key && key !== shown) {
    setShown(key);
    setSwapped(shown !== null);
  }
  const menu = shown ? feed.menus[shown] : null;
  const wanted = key !== null && !!menu;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  /* Mount below the screen first, THEN open. A card that arrives already
     carrying .sheet--in has no earlier position to travel from, so the browser
     skips the transition and it simply appears. Reading a layout value makes
     the starting position real before the class changes. */
  const [up, setUp] = useState(false);
  useLayoutEffect(() => {
    if (wanted) panelRef.current?.getBoundingClientRect();
    setUp(wanted);
  }, [wanted]);

  useEffect(() => {
    if (key !== null || shown === null) return;
    const t = window.setTimeout(() => setShown(null), LEAVE_MS);
    return () => window.clearTimeout(t);
  }, [key, shown]);

  /* Move focus in on open and on every swap, so a screen reader is told what
     it is now looking at instead of silently re-rendering underneath it. */
  useEffect(() => {
    /* preventScroll: on open the heading is still below the screen, and the
       browser would otherwise jump the card up to show it. */
    if (wanted) headingRef.current?.focus({ preventScroll: true });
  }, [key, wanted]);

  useEffect(() => {
    if (!wanted) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      const next = neighbour(order, key, step);
      if (!next) return;
      e.preventDefault();
      swap(next);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [wanted, key, order, swap, close]);

  /* Touch gestures, and which one you get is decided at the END of the gesture
     by its dominant axis:
         sideways  -> switch menus, the same thing the tabs and arrow keys do
         down      -> dismiss, the thing a sheet is expected to do
     The down-swipe is armed only when the content is already at the top.
     Otherwise a flick to scroll back up through the wine list throws the whole
     menu away, which is the classic bottom-sheet bug. */
  useEffect(() => {
    const el = panelRef.current;
    if (!el || !wanted) return;

    let x0: number | null = null;
    let y0 = 0;
    let atTop = false;

    const start = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (!t) return;
      x0 = t.clientX;
      y0 = t.clientY;
      const scroller = el.querySelector(".sheet-scroll");
      atTop = !scroller || scroller.scrollTop <= 0;
    };

    const end = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (x0 === null || !t) return;
      const dx = t.clientX - x0;
      const dy = t.clientY - y0;
      x0 = null;

      if (Math.abs(dx) >= 60 && Math.abs(dx) >= Math.abs(dy) * 1.6) {
        const next = neighbour(order, key, dx < 0 ? 1 : -1);
        if (next) swap(next);
        return;
      }
      /* 90px rather than the 60 a sideways swipe needs: dismissing loses your
         place, so it should take a little more conviction. */
      if (atTop && dy >= 90 && dy >= Math.abs(dx) * 1.6) close();
    };

    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchend", end, { passive: true });
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchend", end);
    };
  }, [wanted, key, order, swap, close]);

  return (
    <div
      className={`sheet${up ? " sheet--in" : ""}`}
      inert={!wanted}
      /* The scrim closes on click — but only when the scrim itself is the
         target. A click that started inside the sheet and finished out here (a
         text selection dragged past the edge) must not count. */
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {menu ? (
        <div className="sheet-panel" ref={panelRef} role="dialog" aria-label={`${menu.name} menu`}>
          <header className="sheet-bar">
            {/* Tabs, never a dropdown: with three or four items a dropdown
                costs a click to reveal what tabs show for nothing. The list is
                the feed's, so a menu Mise starts publishing turns up here with
                no code change — which is how Drinks arrived. */}
            <div className="sheet-tabs" role="tablist" aria-label="Menus">
              {order.map((slug) => (
                <button
                  key={slug}
                  role="tab"
                  type="button"
                  aria-selected={slug === shown}
                  className={`sheet-tab${slug === shown ? " current" : ""}`}
                  onClick={() => slug !== key && swap(slug)}
                >
                  {feed.menus[slug]?.name ?? slug}
                </button>
              ))}
            </div>

            <button className="sheet-close" type="button" onClick={close} aria-label="Close menu">
              <span>Close</span>
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor"
                   strokeWidth="1.3" aria-hidden="true">
                <path d="M1 1l11 11M12 1L1 12" />
              </svg>
            </button>
          </header>

          {/* keyed on the menu, so a swap starts at the top and fades in rather
              than silently repainting under the reader. Not on opening: there
              the whole card is already moving. */}
          <div className={`sheet-scroll${swapped ? " sheet-scroll--swap" : ""}`} key={shown}>
            <DishPhotos>
              {/* Grouped so the centring is one rule on the block rather than
                  three rules that can drift apart. */}
              <div className="sheet-head">
                <h2 className="sheet-name" tabIndex={-1} ref={headingRef}>
                  {menu.name}
                </h2>
                {menu.when ? <p className="sheet-when">{menu.when}</p> : null}
              </div>

              {menu.groups.map((group, i) => (
                <section className="sheet-group" key={`${group.group}-${group.name}`}>
                  {group.group && group.group !== menu.groups[i - 1]?.group ? (
                    <h2 className="sheet-supergroup">{group.group}</h2>
                  ) : null}
                  <h3>{group.name}</h3>
                  {group.note ? <p className="sheet-gnote">{group.note}</p> : null}
                  <ul>
                    {group.items.map((item) => (
                      <li
                        key={item.id}
                        className={item.soldOut ? "is-out" : undefined}
                        data-photo={item.photo?.src}
                        data-placeholder={item.photo?.placeholder ? "" : undefined}
                      >
                        <div className="sheet-item">
                          <span className="sheet-dish">{item.name}</span>
                          {/* An 86'd dish STAYS on the menu, struck through.
                              Removing it makes the page look like it never had
                              the dish; striking it makes the restaurant look
                              open and busy, which is the truth. */}
                          {item.soldOut ? <span className="sheet-86">86</span> : null}
                          {!item.soldOut && item.stock ? (
                            <span className="sheet-stock">{item.stock} left</span>
                          ) : null}
                          {item.price ? <span className="sheet-price">{item.price}</span> : null}
                        </div>
                        {item.desc ? <p className="sheet-desc">{item.desc}</p> : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              {menu.notes.length ? (
                <div className="sheet-notes">
                  {menu.notes.map((note) => <p key={note}>{note}</p>)}
                </div>
              ) : null}
            </DishPhotos>
          </div>
        </div>
      ) : null}
    </div>
  );
}
