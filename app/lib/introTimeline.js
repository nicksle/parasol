import { RISE, WORD, ACT2, BACKDROP } from './introConfig.js';

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const smoothstep = (q) => q * q * (3 - 2 * q);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export const TIMELINE_END = Math.max(
  RISE.dur + 1.2,
  WORD.start + WORD.dur + 0.6,
  ACT2.start + ACT2.dur + 0.4,
  BACKDROP.start + BACKDROP.dur
);

/* The rise. y, scale and tilt all ride one eased progress value, so it reads
   as a single move rather than three that happen to overlap. */
export function riseAt(t) {
  const p = easeOutCubic(clamp01(t / RISE.dur));
  const idle = RISE.spinIdle * Math.PI * 2;
  const start = RISE.spin0 * Math.PI * 2;

  return {
    y: RISE.lift * (1 - p),
    scale: RISE.scale0 + (1 - RISE.scale0) * p,
    tilt: RISE.tiltStart + (RISE.tiltRest - RISE.tiltStart) * p,
    // closed form, so any frame can be computed without stepping to it
    spin: idle * t + (start - idle) * RISE.spinTau * (1 - Math.exp(-t / RISE.spinTau)),
    rate: idle + (start - idle) * Math.exp(-t / RISE.spinTau),
  };
}

/* The wordmark: opacity and Y only. Tracking is fixed. */
export function wordAt(t, layout) {
  const q = (t - WORD.start) / WORD.dur;
  if (q <= 0) return { on: false, opacity: 0, y: layout.wordYStart };

  const e = easeOutCubic(Math.min(1, q));
  return {
    on: true,
    opacity: e,
    y: layout.wordYStart + (layout.wordYEnd - layout.wordYStart) * e,
  };
}

/* Act two: the type grows, the parasol leaves. Position never moves —
   the word scales about its own optical centre.
   `naturalWidth` is the measured ink width of the wordmark at scale 1. */
export function act2At(t, layout, naturalWidth) {
  const q = (t - ACT2.start) / ACT2.dur;
  if (q <= 0) return { scale: 1, opacity: 1, spin: 0, rate: 0 };

  const e = smoothstep(Math.min(1, q));
  const target = layout.viewportW - layout.act2Margin * 2;
  const full = naturalWidth > 0 ? target / naturalWidth : 1;
  const qc = Math.min(1, q);

  return {
    scale: 1 + (full - 1) * e,
    opacity: 1 + (ACT2.parasolTo - 1) * e,
    // rate ramps linearly, so the angle is its integral
    spin: ACT2.exitSpin * Math.PI * 2 * ACT2.dur * ((qc * qc) / 2),
    rate: ACT2.exitSpin * Math.PI * 2 * qc,
  };
}

/* The hero viewBox, in the same units everything else is expressed in.
   Height comes from the REAL window aspect, not the layout's reference
   aspect, so the box always matches the screen exactly. With no letterboxing
   and no cropping, the act-two margins land where they were tuned. */
export const CY_BASE = 40; // composition centre: canopy down through the wordmark

export function heroViewBox(layout, actualAspect, cy = CY_BASE) {
  const w = layout.viewportW;
  const h = w / (actualAspect || layout.aspect);
  return { x: -w / 2, y: cy - h / 2, w, h };
}

/* The camera pan.

   CY_BASE centres the TWO-element composition, canopy above wordmark, and
   that is correct for as long as the parasol is on screen. But the wordmark's
   own position is derived from the shaft length, not from the viewport
   (base = SHAPE.shaft*scale + wordSize + wordY), so once the parasol fades to
   nothing in act two the only thing left on screen is centred on ~59 inside a
   viewport centred on 40 — about 3% of the viewport width low.

   So the camera rides the same eased progress act two uses, from the
   composition centre to the type's own optical centre. The parasol is fading
   out over exactly this interval, so nothing else appears to move. */
export function cyAt(t, wordMid) {
  const q = (t - ACT2.start) / ACT2.dur;
  if (q <= 0) return CY_BASE;
  const e = smoothstep(Math.min(1, q));
  return CY_BASE + (wordMid - CY_BASE) * e;
}

/* The backdrop crossing in behind the type. It runs on its own window rather
   than act two's, because it has to start after the parasol is mostly gone
   (see the note on BACKDROP) and finish on the last frame of the intro.
   Returns eased progress 0..1; the caller applies BACKDROP.opacity. */
export function backdropAt(t) {
  const q = (t - BACKDROP.start) / BACKDROP.dur;
  if (q <= 0) return 0;
  return smoothstep(Math.min(1, q));
}
