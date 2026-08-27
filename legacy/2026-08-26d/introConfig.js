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
