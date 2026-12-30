/* How far the hero has left: 0 at rest, 1 when it is gone.
 *
 * The hero's way out is tied to the scroll position rather than fired by it, so
 * it runs at the speed of the hand, stops when the hand stops, and scrolling
 * back up plays it in reverse — which is the way back in. This only ever READS
 * the position. It does not move the page; the snapping is still all CSS (see
 * docs/vertical-pager-skeleton.md). */

export const HERO = {
  distance: 0.6,     // of a screen's height, from rest to gone
  letterLift: 0.34,  // extra climb per letter, in ems, on top of the page's own
  letterStep: 0.055, // each letter starts this much later than the one before it
  letterFade: 0.55,  // progress at which the wordmark starts to fade
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export const letterLift = (p, i) => {
  const q = clamp01((p - i * HERO.letterStep) / (1 - 6 * HERO.letterStep));
  return HERO.letterLift * q * q * (3 - 2 * q);
};
export const wordFade = (p) =>
  1 - 0.9 * clamp01((p - HERO.letterFade) / (1 - HERO.letterFade));

/** Calls fn(progress) now and whenever it changes. Returns a stop function. */
export function onHeroExit(fn) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let raf = 0;
  let last = -1;
  const read = () => {
    raf = 0;
    const p = clamp01(window.scrollY / (window.innerHeight * HERO.distance));
    if (p !== last) fn((last = p));
  };
  const queue = () => {
    raf ||= requestAnimationFrame(read);
  };
  read();
  const passive = { passive: true };
  window.addEventListener('scroll', queue, passive);
  window.addEventListener('resize', queue, passive);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('scroll', queue);
    window.removeEventListener('resize', queue);
  };
}
