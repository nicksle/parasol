// Every value tuned in the geometry lab. Units are "lab units": the hero
// viewBox is VIEWPORT.w wide, so everything scales with the viewport.

export const SHAPE = {
  ribs: 16,
  r: 107,
  h: 64,
  sag: 11.9,
  bulge: 1.0,
  shaft: 150,
  knob: 6,
  knobRise: 18,
  lineW: 1.5,
};

export const RISE = {
  tiltStart: (46 * Math.PI) / 180,
  tiltRest: (-1 * Math.PI) / 180,
  lift: 29,
  scale0: 0.52,
  dur: 1.8,
  spin0: 2.1,
  spinTau: 0.3,
  spinIdle: 0.07,
};

export const WORD = {
  text: 'PARASOL',
  start: 1.5,
  dur: 0.9,
  track: 0.0,
  fill: '#f0eabb',
};

export const ACT2 = {
  start: 2.5,
  dur: 1.1,
  parasolTo: 0.0,
  exitSpin: -0.05, // rev/s at the end
};

export const TASSEL = {
  attach: 'fringe',
  perGore: 11,
  len: 18,
  spread: (16 * Math.PI) / 180,
  swing: (42 * Math.PI) / 180,
  vary: 0.02,
  lineW: 0.9,
};

export const SHADE = {
  amount: 0.26,
  lightAz: (77 * Math.PI) / 180,
  lightEl: (49 * Math.PI) / 180,
  inside: 0.71,
  lit: '#1B4034',
  shadow: '#061711',
};

/* The hero lockup: wordmark with the tagline hanging under it.

   The camera centres the WORDMARK (see cyAt), which leaves the pair as a whole
   sitting low, because the tagline hangs below and nothing balances it above.
   `lift` raises the camera's resting point so the pair reads centred instead.

   In CSS pixels, not viewBox units, deliberately — the tagline's own size and
   gap are px clamps, so the space between them should not scale with the
   viewport either. Raising this moves BOTH: the tagline is pinned to
   --hero-word-baseline, which the camera moves.

   32 is by eye. Exactly centring the pair means solving
     lift = (gap + taglineHeight) / 2
   which needs the tagline's rendered height — it lives in the hero's HTML, not
   in this SVG. Turn this number rather than trusting the default. */
export const LOCKUP = {
  lift: 32,
};

/* The backdrop that crosses in behind the type during act two.

   PLACEHOLDER. Photo by Valeria Kodra on Unsplash, free under the Unsplash
   License (https://unsplash.com/license) — no attribution required, but it is
   her picture, so: https://unsplash.com/photos/p2q-slsT1A4

   Swap `url` for the real photograph when there is one. Anything works as long
   as it is dark and warm; the scrim in styles.css assumes the type is the
   lightest thing in frame.

   `start` is deliberately LATER than ACT2.start: the parasol's gore fills are
   opaque --field (they are the hidden-line removal), so if the photo arrived
   with the parasol still on screen it would read as a green patch floating
   over the picture. By 2.8s the parasol is most of the way gone. */
export const BACKDROP = {
  url: 'https://images.unsplash.com/photo-1727816563570-f94ae1bbd0ad?auto=format&fit=crop&w=2400&q=80',
  start: 2.8,
  dur: 1.2,
  opacity: 0.9,  // < 1 keeps a little --field in the mix, tying it to the palette
  scale: 1.06,   // starts slightly oversized and settles, so it arrives rather than appears
};

export const INK = {
  line: '#B08D4F',
  field: '#0C2620',
};

// Layout is the only thing that forks between viewports.
export const LAYOUTS = {
  desktop: {
    viewportW: 620,
    aspect: 1.6,
    parasolScale: 1.0,
    wordSize: 42,
    wordYStart: -132,
    wordYEnd: -118,
    act2Margin: 24,
  },
  mobile: {
    viewportW: 330,
    aspect: 0.46,
    parasolScale: 0.78,
    wordSize: 30,
    wordYStart: -118,
    wordYEnd: -106,
    act2Margin: 24,
  },
};

export const BREAKPOINT = 720; // px; below this we use the mobile layout

export function layoutFor(widthPx) {
  return widthPx < BREAKPOINT ? LAYOUTS.mobile : LAYOUTS.desktop;
}
