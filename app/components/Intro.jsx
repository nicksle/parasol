import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import Parasol from './Parasol.jsx';
import {
  riseAt,
  wordAt,
  act2At,
  heroViewBox,
  cyAt,
  CY_BASE,
  backdropAt,
  TIMELINE_END,
} from '../lib/introTimeline.js';
import { WORD, SHAPE, BACKDROP, LOCKUP, layoutFor } from '../lib/introConfig.js';
import { PALETTES, getLight, watchLight } from '../lib/light.js';
import { onHeroExit, letterLift, wordFade } from '../lib/heroMotion.js';

/* The wordmark and the tagline are centred on the screen as one block. The
   tagline is HTML with its own gap, size and line count, so ask it: the lift is
   half of what it adds below the wordmark, down to the last line's ink. */
function measureLockup() {
  const tag = document.querySelector('.hero-tagline');
  if (!tag?.offsetHeight) return LOCKUP.lift;
  const cs = getComputedStyle(tag);
  const size = parseFloat(cs.fontSize);
  // the empty part of the last line, under its capitals
  const under = (parseFloat(cs.lineHeight) - size * 0.72) / 2;
  return (parseFloat(cs.marginTop) + tag.offsetHeight - under) / 2;
}

/**
 * Three beats on one clock:
 *
 *   0.0 – 1.8   parasol rises, scales and tilts from 46 degrees to -1
 *   1.5 – 2.4   wordmark fades in and drifts down into place
 *   2.5 – 3.6   wordmark grows to the viewport edges, parasol fades out
 *   4.0         onDone
 *
 * `settled` mounts it already on its last frame, for a visitor who arrived on
 * a deep link: no animation, but the hero they scroll up to is the same hero.
 * `ivy` lets the plant on the wordmark respond to the pointer (lib/ivy.js).
 *
 * onDone fires but the intro does NOT unmount itself — see the note at the
 * bottom of this file about the handoff.
 */
export default function Intro({ onDone, className = '', settled = false, ivy = false }) {
  // day or night over the restaurant; can change under an open page
  const palette = PALETTES[useSyncExternalStore(watchLight, getLight, () => 'night')];
  const paletteRef = useRef(palette);
  paletteRef.current = palette;

  const svgRef = useRef(null);
  const parasolRef = useRef(null);
  const parasolWrapRef = useRef(null);
  const wordWrapRef = useRef(null);
  const wordRef = useRef(null);
  const backdropRef = useRef(null);
  const ivyBackRef = useRef(null);
  const ivyFrontRef = useRef(null);
  // lets the resize effect below re-render the settled end frame
  const drawRef = useRef(null);

  const naturalWidthRef = useRef(0);
  const ascentRatioRef = useRef(0.72);
  // half of everything hanging under the wordmark, px: see measureLockup
  const liftRef = useRef(LOCKUP.lift);
  // the wordmark's optical centre, in viewBox units — what act two scales about
  const midRef = useRef(CY_BASE);
  // where the camera actually lands: that centre, raised by LOCKUP.lift
  const cyTargetRef = useRef(CY_BASE);
  const rafRef = useRef(0);
  const doneRef = useRef(settled);

  const [view, setView] = useState(() => ({
    layout: layoutFor(typeof window === 'undefined' ? 1440 : window.innerWidth),
    aspect:
      typeof window === 'undefined' ? 1.6 : window.innerWidth / window.innerHeight,
  }));
  const { layout } = view;

  /* The camera's resting centre. It animates per-frame through the raf loop
     (attribute writes, no re-render), and is committed to state once at the
     end so that a resize AFTER the intro re-renders the settled frame rather
     than snapping the viewBox back to CY_BASE. */
  const [cy, setCy] = useState(CY_BASE);

  // live aspect for the raf loop — the effect below does not re-run on resize
  const aspectRef = useRef(view.aspect);
  aspectRef.current = view.aspect;

  useEffect(() => {
    /* The stage's own height, not the window's: once the wordmark scrolls with
       the page, a phone's address bar sliding away must not resize it. */
    const onResize = () =>
      setView({
        layout: layoutFor(window.innerWidth),
        aspect:
          window.innerWidth / (svgRef.current?.clientHeight || window.innerHeight),
      });
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const box = heroViewBox(layout, view.aspect, cy);

  // Measure the wordmark's real ink width once the font is ready. Act two
  // solves its scale from this, so a font swapping in late would otherwise
  // leave the type ending at the wrong size.
  useLayoutEffect(() => {
    let cancelled = false;

    const measure = () => {
      if (cancelled || !wordRef.current) return;
      try {
        naturalWidthRef.current = wordRef.current.getComputedTextLength();
        /* Real ink height, so act two scales about the true optical centre.
           From the canvas and not getBBox(): that returns the font's line box,
           which has a band of nothing above the capitals and put the whole
           lockup a good 30px low. */
        const c = document.createElement('canvas').getContext('2d');
        c.font = `400 100px ${getComputedStyle(wordRef.current).fontFamily}`;
        const asc = c.measureText(WORD.text).actualBoundingBoxAscent / 100;
        if (asc > 0) ascentRatioRef.current = asc;
        liftRef.current = measureLockup();
      } catch {
        naturalWidthRef.current = layout.wordSize * 0.62 * WORD.text.length;
      }
    };

    measure();
    if (document.fonts?.ready) document.fonts.ready.then(measure);
    return () => {
      cancelled = true;
    };
  }, [layout]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const draw = (t) => {
      const m = riseAt(t);
      const a2 = act2At(t, layout, naturalWidthRef.current);
      const w = wordAt(t, layout);

      parasolRef.current?.setFrame({
        tilt: m.tilt,
        spin: m.spin + a2.spin,
        rate: m.rate + a2.rate,
        y: m.y,
        scale: m.scale,
        opacity: a2.opacity,
      });

      if (parasolWrapRef.current) {
        parasolWrapRef.current.setAttribute(
          'transform',
          `scale(${layout.parasolScale})`
        );
      }

      // baseline is measured from the scaled shaft end, so the type stays
      // locked to the parasol rather than drifting when the layout changes
      // shaftEnd = apexY + H*cos(tilt) + shaft, and apexY = -H*cos(tilt),
      // so it is exactly SHAPE.shaft at any tilt
      const base = SHAPE.shaft * layout.parasolScale + layout.wordSize + w.y;
      const mid = base - (layout.wordSize * ascentRatioRef.current) / 2;

      wordRef.current?.setAttribute('y', base.toFixed(2));
      wordWrapRef.current?.setAttribute(
        'transform',
        `translate(0,${(mid * (1 - a2.scale)).toFixed(3)}) scale(${a2.scale.toFixed(4)})`
      );
      wordWrapRef.current?.setAttribute('opacity', w.opacity.toFixed(3));

      // the photograph, arriving as the parasol leaves
      const bd = backdropAt(t);
      if (backdropRef.current) {
        backdropRef.current.style.opacity = (bd * paletteRef.current.photoOpacity).toFixed(3);
        const bs = 1 + (BACKDROP.scale - 1) * (1 - bd);
        backdropRef.current.style.transform = `scale(${bs.toFixed(4)})`;
      }

      /* Act two scales the word about `mid`, so that is where the camera would
         go to centre the wordmark alone. Raising the camera by the lockup's lift
         instead centres the wordmark + tagline pair: a bigger cy means the
         viewBox window sits lower in content space, so the content rides up.
         The tagline follows for free — it is pinned to the baseline this
         publishes below. */
      midRef.current = mid;
      const pxPerUnit = window.innerWidth / layout.viewportW;
      cyTargetRef.current = mid + liftRef.current / pxPerUnit;
      const vb = heroViewBox(layout, aspectRef.current, cyAt(t, cyTargetRef.current));
      svgRef.current?.setAttribute(
        'viewBox',
        `${vb.x} ${vb.y.toFixed(2)} ${vb.w} ${vb.h.toFixed(2)}`
      );

      /* Publish where the wordmark's baseline actually landed, in px from the
         top of the viewport, so HTML outside this SVG can hang off it. The
         hero tagline needs this: the wordmark's final size is solved at
         runtime from measured text metrics, so no stylesheet can know it.
         preserveAspectRatio is a no-op here (the box is built from the real
         window aspect), so the mapping is a plain scale. */
      const baselineNow = mid + (base - mid) * a2.scale;
      document.documentElement.style.setProperty(
        '--hero-word-baseline',
        `${((baselineNow - vb.y) * pxPerUnit).toFixed(1)}px`
      );
    };

    drawRef.current = draw;

    /* Already finished (a breakpoint cross re-runs this effect). Render the
       end frame instead of replaying the whole intro behind the live site. */
    if (doneRef.current) {
      draw(TIMELINE_END);
      setCy(cyTargetRef.current);
      return;
    }

    if (reduce) {
      draw(TIMELINE_END);
      setCy(cyTargetRef.current);
      const id = setTimeout(() => {
        doneRef.current = true;
        onDone?.();
      }, 900);
      return () => clearTimeout(id);
    }

    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const t = (ts - t0) / 1000;
      draw(Math.min(t, TIMELINE_END));

      if (t >= TIMELINE_END) {
        if (!doneRef.current) {
          doneRef.current = true;
          setCy(cyTargetRef.current);
          onDone?.();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);

    // any input skips straight to the end state
    const skip = () => {
      cancelAnimationFrame(rafRef.current);
      draw(TIMELINE_END);
      if (!doneRef.current) {
        doneRef.current = true;
        setCy(cyTargetRef.current);
        onDone?.();
      }
    };
    const opts = { passive: true };
    window.addEventListener('pointerdown', skip, opts);
    window.addEventListener('keydown', skip, opts);
    window.addEventListener('wheel', skip, opts);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('wheel', skip);
    };
  }, [layout, onDone]);

  /* The raf loop stops at TIMELINE_END, but the end frame is now the hero —
     it has to survive a resize. `view` changes on every resize (the main
     effect above does not, since `layout` only changes at the breakpoint), so
     this redraws the settled frame: viewBox, camera centre, backdrop and the
     published baseline all recomputed for the new window. */
  useLayoutEffect(() => {
    liftRef.current = measureLockup();
    if (doneRef.current) drawRef.current?.(TIMELINE_END);
  }, [view, palette]);

  /* The way out: as the hero scrolls off, the letters peel away one after the
     next, a little faster than the page. `dy` is relative, so each entry is the
     difference from the letter before; it moves glyphs without re-setting the
     word, so kerning and the measured width are untouched. */
  useEffect(() => {
    if (!ivy) return;
    return onHeroExit((p) => {
      const word = wordRef.current;
      if (!word) return;
      let before = 0;
      const dy = Array.from(WORD.text, (_, i) => {
        const y = -letterLift(p, i) * layout.wordSize;
        const step = y - before;
        before = y;
        return step.toFixed(3);
      });
      word.setAttribute('dy', p ? dy.join(' ') : '0');
      const fade = wordFade(p).toFixed(3);
      wordWrapRef.current?.setAttribute('opacity', fade);
      for (const cv of [ivyBackRef.current, ivyFrontRef.current]) cv.style.opacity = fade;
    });
  }, [ivy, layout]);

  useEffect(() => {
    if (!ivy) return;
    let stop = null;
    let gone = false;
    /* Its own chunk, fetched once the hero is live: nobody waits on a hover
       effect to see the page. If it never arrives, the wordmark is just type. */
    import('../lib/ivy.js')
      .then(({ createIvy }) => {
        if (gone) return;
        stop = createIvy({
          word: wordRef.current,
          back: ivyBackRef.current,
          front: ivyFrontRef.current,
        });
      })
      .catch(() => {});
    return () => {
      gone = true;
      stop?.();
    };
  }, [ivy, layout]);

  return (
    <div className={`intro${className ? ' ' + className : ''}`} aria-hidden="true">
      <div
        ref={backdropRef}
        className="intro-backdrop"
        style={{ backgroundImage: `url(${palette.photo})` }}
      />
      {/* The wordmark sits between these two, which is what lets a stem pass
          behind a letter and come back in front of it. */}
      <canvas ref={ivyBackRef} className="ivy ivy--back" />
      <svg
        ref={svgRef}
        className="intro-stage"
        viewBox={`${box.x} ${box.y.toFixed(2)} ${box.w} ${box.h.toFixed(2)}`}
        preserveAspectRatio="xMidYMid meet"
      >
        <g ref={parasolWrapRef}>
          <Parasol ref={parasolRef} palette={palette} />
        </g>
        <g ref={wordWrapRef} opacity="0">
          <text
            ref={wordRef}
            className="intro-word"
            x="0"
            y="0"
            textAnchor="middle"
            fontSize={layout.wordSize}
            letterSpacing={WORD.track * layout.wordSize}
            fill={palette.word}
          >
            {WORD.text}
          </text>
        </g>
      </svg>
      <canvas ref={ivyFrontRef} className="ivy ivy--front" />
      <span className="sr-only">{WORD.text}</span>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   HANDOFF

   Act two ends with the wordmark filling the viewport. If the intro unmounts
   at that moment the type vanishes, so this component keeps rendering after
   onDone. Two ways to finish it, both fine:

   a) The hero renders its own <h1> sized to match the intro's final frame,
      the intro cross-fades out over ~200ms, and nothing visibly moves.
      Final on-screen cap height = layout.wordSize * scale * (viewportPx /
      layout.viewportW), where scale = (viewportW - 2*margin) / naturalWidth.

   b) The intro stays mounted as the hero's background layer and the page
      scrolls over it. Simpler, but the intro's SVG has to stop being
      aria-hidden and the <h1> has to live inside it.
--------------------------------------------------------------------------- */
