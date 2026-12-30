import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

/* The picture that pops out beside a dish.
 *
 * One card for the whole menu rather than one per dish: running down the list
 * then glides the same card from row to row with the picture changing on it,
 * instead of a dozen boxes opening and shutting. Rows opt in by carrying
 * data-photo; a row without one lets the card go.
 *
 * A mouse shows it by hovering, a finger by tapping the dish, and a second tap
 * puts it away. It is decoration on top of a complete menu, so it is hidden
 * from screen readers and never takes a click or focus. */

/* Crossing the gap between two rows is not leaving the list. */
const LINGER_MS = 140;
const EDGE = 16;

type Shot = { src: string; mark: boolean };
type Card = { now: Shot; before: Shot | null; x: number; y: number; w: number; side: boolean; n: number };

export default function DishPhotos({ children }: { children: ReactNode }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLElement | null>(null);
  const timer = useRef(0);
  const [card, setCard] = useState<Card | null>(null);
  const [on, setOn] = useState(false);
  /* Glide only when it is already up; a fresh card must not fly in from
     wherever the last one was. */
  const [glide, setGlide] = useState(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  /* The dish whose picture is up is lit for as long as it is up, which is what
     tells a phone which one was tapped. */
  const light = (row: HTMLElement | null) => {
    rowRef.current?.removeAttribute("data-lit");
    row?.setAttribute("data-lit", "");
    rowRef.current = row;
  };

  const hide = () => {
    window.clearTimeout(timer.current);
    light(null);
    setOn(false);
  };

  const show = (row: HTMLElement) => {
    const body = bodyRef.current;
    const scroller = body?.closest(".sheet-scroll");
    const src = row.dataset.photo;
    if (!body || !scroller || !src) return;
    window.clearTimeout(timer.current);
    if (rowRef.current === row) return;
    light(row);

    const r = row.getBoundingClientRect();
    const b = body.getBoundingClientRect();
    const s = scroller.getBoundingClientRect();

    /* In the margin beside the column when there is one. When there is not (a
       tablet, a phone) it hangs under the dish instead, or above it near the
       foot of the screen, so it never covers the name you are pointing at. */
    const edge = (row.closest(".sheet-group") ?? row).getBoundingClientRect().right;
    const margin = s.right - edge;
    const side = margin >= 210;
    const w = side ? Math.min(250, margin - 28 - EDGE * 2) : Math.min(190, s.width * 0.44);
    const h = w * 1.25;
    const x = side ? edge + 28 : r.right - w;
    let y = side ? r.top + r.height / 2 - h / 2 : r.bottom + 8;
    if (!side && y + h > s.bottom - EDGE) y = r.top - h - 8;
    if (side) y = Math.max(s.top + EDGE, Math.min(y, s.bottom - h - EDGE));

    const now = { src, mark: "placeholder" in row.dataset };
    setGlide(on);
    setCard((c) => ({
      now,
      before: on && c ? c.now : null,
      x: x - b.left,
      y: y - b.top,
      w,
      side,
      n: c && c.now.src === src ? c.n : (c?.n ?? 0) + 1,
    }));
    setOn(true);
  };

  const rowAt = (e: { target: EventTarget }) =>
    (e.target as Element).closest<HTMLElement>("li[data-photo]");

  const onOver = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const row = rowAt(e);
    if (row) return show(row);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(hide, LINGER_MS);
  };

  const onUp = (e: PointerEvent) => {
    if (e.pointerType !== "touch") return;
    /* a scroll ends in pointercancel, not here, so this is a real tap */
    const row = rowAt(e);
    if (row && row !== rowRef.current) show(row);
    else hide();
  };

  return (
    <div
      className="wrap sheet-body"
      ref={bodyRef}
      onPointerOver={onOver}
      onPointerLeave={(e) => e.pointerType !== "touch" && hide()}
      onPointerUp={onUp}
    >
      {children}
      {card ? (
        <div
          className={`dish-pop${on ? " dish-pop--on" : ""}${glide ? " dish-pop--glide" : ""}${card.side ? "" : " dish-pop--under"}`}
          style={{ width: card.w, transform: `translate3d(${card.x}px, ${card.y}px, 0)` }}
          aria-hidden="true"
        >
          <div className="dish-card">
            <div className="dish-frame">
              {card.before && card.before.src !== card.now.src ? <img src={card.before.src} alt="" /> : null}
              {/* a photo that fails to load is a dish without a photo */}
              <img key={card.n} className="dish-now" src={card.now.src} alt="" onError={hide} />
            </div>
            {card.now.mark ? <span className="dish-mark">Photo to come</span> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
