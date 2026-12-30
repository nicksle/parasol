// The hero's ivy.
//
// IVY is the dials: the same block the preview's "Copy settings" button copies,
// so a look tuned there can be pasted straight over this one. Everything below
// it is how the plant is built and painted, and is not worth turning by hand.
//
// Lengths are in EMS of the wordmark's on-screen size, so the plant keeps its
// proportion to the letters on a phone and on a 27" display. Times are seconds.

export const IVY = {
  leaf: "heart",        // classic, heart, birdsfoot, boston, ruffled, variegated, mixed
  paint: "water",       // water, oil, acrylic, soft (pastel)
  vines: 2,             // per letter, all starting where the cursor touched
  length: 1.95,         // the longest vine
  leaves: 3.6,          // per em of vine
  size: 0.077,          // average leaf
  variance: 27,         // +/- percent around that average
  taper: 32,            // percent smaller by the growing tip
  thickness: 65,        // percent of the paint's natural vine
  wraps: 2.8,           // winds round a letter's stroke, per em of vine
  grow: 1.2,            // cursor touches a letter -> vines at full length
  linger: 0.8,          // how long a letter keeps its ivy after you leave it
};

export const BUILD = {
  /* touch screens, where it runs along the name by itself; seconds */
  cascade: 0.3,         // between one letter starting and the next
  rest: 2.4,            // each letter's ivy stands this long, fully grown
  leave: 0.9,           // un-drawing speed, as a multiple of drawing speed
  retreat: 1.7,         // un-drawing speed, as a multiple of drawing speed
  overhang: 0.032,      // how far a wind swings clear of the stroke's edge
  fps: 24,              // the drawing advances on this clock, not the display's
  boil: 5,              // pastel only: redraws per second once grown
  wobble: 0.0024,
  loose: 1.07,          // how far paint may run past a leaf's outline; 1 = never
  sharp: 2,             // most device pixels per CSS px

  /* On a phone the wordmark is a quarter the size and true-to-scale leaves turn
     to crumbs. Below `fullEm` px the leaves and vines grow by up to `small`,
     with fewer of them, and the paper's grain gets finer to match. */
  fullEm: 240,
  small: 1.3,
};

// Pastel's greens. Lit for the dark photograph; the deep tones carry it across the cream letters.
export const GREENS = {
  stem: ['#5a7a38', '#93a958'],
  edge: '#2c4a2c',
  vein: '#dfe2ae',
  // [body, light side]
  leaves: [
    ['#5b7d38', '#a3b85c'],
    ['#4a6f36', '#8caa54'],
    ['#6f8a3e', '#bcc46a'],
    ['#41663a', '#86a458'],
    ['#8a8f3e', '#cdbd66'],
  ],
};

/* What each paint does. `texture` is for lib/pastel.js:
   grain   size of the paper's tooth, CSS px
   bite    0 = smooth, 1 = only the paper's peaks take colour
   smear   opacity of the film left between them
   relief  how thick the paint stands
   mottle  unevenness of the colour
   warp    how far edges wander, in grains
   pass    1 = already painted; texture it but do not break it up */
export const PAINTS = {
  soft: {
    leafDraw: 0.7, stemW: 0.0165, shadow: '#3b3f1c', press: 0.8,
    texture: { grain: 0.95, bite: 0.62, smear: 0.97, relief: 0.08, mottle: 0.2 },
  },
  /* Paint. Each leaf palette is [deep, mid, light, glint]. */
  water: {
    paint: 'water', leafDraw: 1.1, stemW: 0.0135, shadow: 'rgba(70,74,30,0.2)', stems: ['#4d7a4a', '#8db06a', '#a9c37c', '#c9d79a'],
    texture: { pass: 1, grain: 1.5, warp: 2.3, smear: 0.94, relief: 0, mottle: 0.24 },
    palettes: [
      ['#2f6f5c', '#6fa866', '#a9cf86', '#d8b85a'], ['#2f6b4a', '#5fa070', '#9ccf9a', '#5fa6a0'],
      ['#4d7a3a', '#93b858', '#cfd987', '#e0c068'], ['#2a6a68', '#5a9f8a', '#a2d0ae', '#93b858'],
    ],
  },
  oil: {
    paint: 'oil', leafDraw: 0.95, loose: 1.05, stemW: 0.019, shadow: 'rgba(40,38,14,0.34)', stems: ['#2c3d20', '#4f6b33', '#86994a', '#bfc276'],
    texture: { pass: 1, grain: 1.2, warp: 2.4, smear: 1, relief: 0.62, mottle: 0.16 },
    palettes: [
      ['#1f4322', '#4a7d34', '#8db04a', '#e3dc8c'], ['#1b4030', '#37703f', '#72a058', '#cddb94'],
      ['#34501c', '#6d8f35', '#b3b94e', '#f0df94'], ['#1a3f3a', '#35705a', '#79a777', '#d6dfa8'],
    ],
  },
  acrylic: {
    paint: 'acrylic', leafDraw: 0.75, loose: 1, stemW: 0.0165, shadow: 'rgba(48,52,20,0.32)', stems: ['#2f6b41', '#4f9a4e', '#4f9a4e', '#a5cf6a'],
    texture: { pass: 1, grain: 1, warp: 0.8, smear: 1, relief: 0.12, mottle: 0.05 },
    palettes: [
      ['#1f5c42', '#3d9455', '#86c25c', '#dfe58f'], ['#17504a', '#2f8468', '#6dbb84', '#c9e8a8'],
      ['#3f6e2c', '#74a83e', '#b9d35a', '#f0ea9c'],
    ],
  },
};
