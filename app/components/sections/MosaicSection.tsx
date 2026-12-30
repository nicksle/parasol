import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Section } from "~/content/types";
import Picture from "../Picture";

type Mosaic = Extract<Section, { kind: "mosaic" }>;

/* One sentence over a slow carousel of the room, and behind it the room
 * itself. See content/mosaic.ts for the geometry of the drifting tiles.
 *
 * OPENING IT is one gesture: the sentence and the strip pan a screen to the
 * left as a single sheet, a row of large photographs comes in from the right at
 * the same pace, and the photograph that was drifting past grows across to
 * become the first card. Closing runs it backwards, into the same tile. Click a
 * tile and it is that one that grows.
 *
 * After that the row is an ordinary sideways scroller with CSS snapping, so
 * swiping it is the browser's own swipe. The only thing added is dragging it
 * with a mouse, which browsers do not do. */

/* Every tile is drawn between about 250 and 440 CSS px wide, so the browser
   should never reach past the 480 derivative on a 1x screen. Without this it
   assumes full-viewport and downloads the 1067 for all eight. */
const TILE_SIZES = "(max-width: 820px) 42vw, 13vw";
const CARD_SIZES = "(max-width: 820px) 82vw, 44vw";

/* The pan. Has to match --pan in mosaic.css. */
const PAN_MS = 1200;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function MosaicSection({
  section,
  isFirst,
}: {
  section: Mosaic;
  isFirst: boolean;
}) {
  const Tag = isFirst ? "h1" : "h2";
  const { tiles } = section;

  const root = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const from = useRef<HTMLElement | null>(null);
  const timer = useRef(0);
  const frame = useRef(0);

  const [open, setOpen] = useState(false);
  const [first, setFirst] = useState(0);
  const [at, setAt] = useState(0);
  /* The large photographs are fetched when this panel is reached, not before. */
  const [near, setNear] = useState(false);
  const cards = tiles.map((_, i) => tiles[(first + i) % tiles.length]!);

  const settle = (done: () => void) => {
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    timer.current = window.setTimeout(done, calm() ? 0 : PAN_MS + 40);
  };

  const show = (picked?: HTMLElement) => {
    const el = root.current;
    const r = row.current;
    if (!el || !r || open) return;

    /* No tile clicked: take the sharp one on screen that has furthest to run,
       so it is the one least likely to be leaving. */
    const seen = (t: HTMLElement) => {
      const b = t.getBoundingClientRect();
      return b.left > 0 && b.right < innerWidth;
    };
    const all = [...el.querySelectorAll<HTMLElement>(".mos-t")].filter(seen);
    const x = (t: HTMLElement) => t.getBoundingClientRect().left + (t.dataset.plane === "mid" ? innerWidth : 0);
    const tile = picked ?? all.sort((a, b) => x(b) - x(a))[0];

    flushSync(() => {
      setFirst(tile ? Number(tile.dataset.i) : 0);
      setAt(0);
      setOpen(true);
    });
    r.scrollLeft = 0;
    r.style.translate = "";

    const pic = r.querySelector("img")!;
    if (tile) {
      const a = tile.getBoundingClientRect();
      /* the figure, not the picture: that one is waiting off to the side */
      const b = r.firstElementChild!.getBoundingClientRect();
      pic.style.setProperty("--from", `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})`);
      pic.style.setProperty("--soft", tile.dataset.plane === "mid" ? "0px" : "9px");
      /* the small one it already has, so there is something to grow from even
         if the large one is still on its way */
      pic.style.background = `url("${tile.querySelector("img")!.currentSrc}") 0 0 / 100% 100%`;
      tile.style.visibility = "hidden";
      from.current = tile;
    }
    pic.getBoundingClientRect(); // make the starting place real before moving
    el.classList.add("room--moving", "room--open");
    back.current?.focus({ preventScroll: true });
    settle(() => {
      el.classList.remove("room--moving");
      el.classList.add("room--ready");
    });
  };

  const hide = (now = false) => {
    const el = root.current;
    const r = row.current;
    if (!el || !r || !el.classList.contains("room--open")) return;
    const done = () => {
      el.classList.remove("room--moving");
      if (from.current) from.current.style.visibility = "";
      from.current = null;
      r.style.translate = "";
      r.scrollLeft = 0;
    };
    const gone = r.scrollLeft;
    el.classList.remove("room--ready");
    el.classList.toggle("room--moving", !now);
    el.classList.remove("room--open");
    flushSync(() => setOpen(false)); // the button must stop being inert to take focus
    settle(done);
    if (now) return done();
    /* Rewind the row in step with the pan, so the first card is back at the
       front in time to shrink into its tile. It has stopped being a scroller
       by now, so this is a translate. */
    r.style.translate = `${-gone}px 0`;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / (PAN_MS * 0.7));
      r.style.translate = `${-gone * (1 - k) ** 3}px 0`;
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    if (gone && !calm()) frame.current = requestAnimationFrame(step);
    opener.current?.focus({ preventScroll: true });
  };

  /* Scrolling to another panel puts it away. */
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e!.intersectionRatio < 0.4) hide(true);
      else setNear(true);
    }, { threshold: [0.4] });
    io.observe(root.current!.querySelector(".gallery")!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") hide(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);
  useEffect(() => () => { clearTimeout(timer.current); cancelAnimationFrame(frame.current); }, []);

  const lefts = () => {
    const c = [...(row.current?.children ?? [])] as HTMLElement[];
    return c.map((k) => k.offsetLeft - c[0]!.offsetLeft);
  };
  const track = () => {
    const r = row.current;
    if (!r) return;
    const end = r.scrollLeft >= r.scrollWidth - r.clientWidth - 4;
    const near = lefts().reduce((b, l, i, a) => (Math.abs(l - r.scrollLeft) < Math.abs(a[b]! - r.scrollLeft) ? i : b), 0);
    setAt(end && r.scrollLeft > 0 ? tiles.length - 1 : near);
  };
  const go = (step: number) => {
    const r = row.current!;
    const max = r.scrollWidth - r.clientWidth;
    const l = lefts();
    /* the last few cards share one resting place, at the end of the row */
    const to = step > 0 ? l.find((v) => v > r.scrollLeft + 8) : l.filter((v) => v < r.scrollLeft - 8).pop();
    r.scrollTo({ left: Math.min(max, to ?? (step > 0 ? max : 0)), behavior: calm() ? "auto" : "smooth" });
  };

  /* Drag with a mouse. Touch and trackpads already swipe by themselves. */
  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = row.current;
    if (e.pointerType !== "mouse" || e.button || !r) return;
    e.preventDefault();
    const x0 = e.clientX;
    const s0 = r.scrollLeft;
    r.classList.add("gal-row--held");
    const move = (m: PointerEvent) => { r.scrollLeft = s0 + x0 - m.clientX; };
    const up = (m: PointerEvent) => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      const d = x0 - m.clientX;
      const l = lefts();
      const to = d > 40 ? l.find((v) => v >= r.scrollLeft) : d < -40 ? l.filter((v) => v <= r.scrollLeft).pop() : s0;
      r.scrollTo({ left: to ?? r.scrollWidth, behavior: calm() ? "auto" : "smooth" });
      /* snapping back on straight away would cut the glide short */
      setTimeout(() => r.classList.remove("gal-row--held"), 500);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  };

  const arrow = (
    <svg viewBox="0 0 46 10" fill="none" stroke="currentColor" strokeWidth="1"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M0 5h44M39 1l5 4-5 4" />
    </svg>
  );

  return (
    <div className="room" ref={root}>
      <div className="mosaic" aria-hidden="true">
        <div className="mos-track">
          {/* Two identical copies. The second is what the first slides away to
              reveal, and the reset lands them exactly on top of each other. */}
          {[0, 1].map((copy) => (
            <div className="mos-cycle" key={copy}>
              {tiles.map((tile, i) => (
                <div
                  key={tile.image.name}
                  className="mos-t"
                  data-plane={tile.plane}
                  data-i={i}
                  onClick={(e) => show(e.currentTarget)}
                  style={{
                    left: `${tile.x}%`,
                    top: `${tile.y}%`,
                    width: `${tile.w}%`,
                    aspectRatio: `${tile.image.width} / ${tile.image.height}`,
                  }}
                >
                  {/* alt="": the strip is aria-hidden. The same photographs
                      are described in the gallery the button opens. */}
                  <Picture image={tile.image} alt="" sizes={TILE_SIZES} loading="eager" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="wrap about" inert={open}>
        <Tag id={`${section.id}-heading`} className="reveal about-line">
          <span className="about-lead">{section.heading.lead}</span>
          <em className="about-turn">{section.heading.turn}</em>
        </Tag>
        <button
          ref={opener}
          type="button"
          className="about-open reveal"
          aria-expanded={open}
          onClick={() => show()}
        >
          {section.open}
          <span className="about-arrow">{arrow}</span>
        </button>
      </div>

      <div
        className="gallery"
        role="group"
        aria-label="Photographs of the room"
        inert={!open}
      >
        <div className="gal-bar">
          <button ref={back} type="button" className="gal-back" onClick={() => hide()}>
            <span className="about-arrow">{arrow}</span>Back
          </button>
          <span className="gal-count">{at + 1} / {tiles.length}</span>
          <button type="button" className="gal-step gal-prev" onClick={() => go(-1)} aria-disabled={at === 0} aria-label="Previous photograph">{arrow}</button>
          <button type="button" className="gal-step" onClick={() => go(1)} aria-disabled={at === tiles.length - 1} aria-label="Next photograph">{arrow}</button>
        </div>
        <div className="gal-row" ref={row} tabIndex={0} onScroll={track} onPointerDown={drag}>
          {cards.map(({ image, caption }) => (
            <figure
              key={image.name}
              className="gal-card"
              style={{ "--ratio": image.width / image.height } as React.CSSProperties}
            >
              <Picture image={image} sizes={CARD_SIZES} loading={near ? "eager" : "lazy"} />
              <figcaption>{caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
