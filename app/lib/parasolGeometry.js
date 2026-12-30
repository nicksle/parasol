import { SHAPE, TASSEL, SHADE, INK } from './introConfig.js';

/* ---------- colour ---------- */

function toRGB(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex(c) {
  return (
    '#' +
    c
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
}
export function mix(a, b, t) {
  const A = toRGB(a);
  const B = toRGB(b);
  return toHex([0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * t));
}

/* ---------- variation ----------
   Seeded on the rib index and NEVER on the spin angle. Seed it on anything
   that changes per frame and the whole hem shimmers.                        */

function rnd(n) {
  const x = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
}
function vary(seed, amount) {
  return 1 + (rnd(seed) * 2 - 1) * amount;
}

/* ---------- shading ----------
   Lambert on the cone's real outward normal. `facing < 0` means we are
   looking at the underside, which is lit mostly by light coming THROUGH the
   fabric rather than falling on it.                                          */

function shadeFor(m, sinT, cosT, pal) {
  if (pal.shade <= 0) return pal.field;

  let nx = SHAPE.h * Math.cos(m);
  let ny = SHAPE.r;
  let nz = SHAPE.h * Math.sin(m);
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;

  const inside = ny * sinT + nz * cosT < 0;

  const lx = Math.cos(SHADE.lightEl) * Math.sin(SHADE.lightAz);
  const ly = Math.sin(SHADE.lightEl);
  const lz = Math.cos(SHADE.lightEl) * Math.cos(SHADE.lightAz);

  let lam = nx * lx + ny * ly + nz * lz;
  if (inside) lam = Math.max(0, -lam) * 0.4 + Math.max(0, lam) * 0.55;
  lam = Math.max(0, Math.min(1, lam));

  let base = mix(pal.shadow, pal.lit, lam);
  if (inside) base = mix(base, pal.shadow, SHADE.inside);
  return mix(pal.field, base, pal.shade);
}

/* ---------- fringe ---------- */

function fringeD(p, a, step, sinT, cosT, sw, i) {
  const per = Math.round(TASSEL.perGore);
  const v = TASSEL.vary;
  let d = '';

  for (let j = 0; j < per; j++) {
    const t = (j + 0.5) / per;
    const u = 1 - t;
    // sample the same quadratic that draws the scallop
    const bx = u * u * p.x0 + 2 * u * t * p.cx + t * t * p.x2;
    const by = u * u * p.y0 + 2 * u * t * p.cy + t * t * p.y2;

    const seed = i * 97 + j;
    const ang = a + t * step;
    const swj = sw * vary(seed + 5, v * 0.55);

    // gravity and the outward radial, both projected, blended by swing
    const ox = Math.cos(ang);
    const oy = Math.sin(ang) * sinT;
    const dx = ox * Math.sin(swj);
    const dy = cosT * Math.cos(swj) + oy * Math.sin(swj);

    const jit = (rnd(seed + 41) * 2 - 1) * v * 0.26;
    const cs = Math.cos(jit);
    const sn = Math.sin(jit);
    const rx = dx * cs - dy * sn;
    const ry = dx * sn + dy * cs;

    const L = TASSEL.len * vary(seed, v * 0.5);
    d +=
      (d ? ' ' : '') +
      `M ${bx.toFixed(2)} ${by.toFixed(2)} L ${(bx + rx * L).toFixed(2)} ${(
        by +
        ry * L
      ).toFixed(2)}`;
  }
  return d;
}

/* ---------- the drawing ----------
   Returns one depth-sorted list. Gores carry a fill; fringe carries none.
   They share the sort so a far hem ends up behind the canopy.                */

const NIGHT = { field: INK.field, lit: SHADE.lit, shadow: SHADE.shadow, shade: SHADE.amount };

export function buildParasol(tilt, spin, swing, pal = NIGHT) {
  const sinT = Math.sin(tilt);
  const cosT = Math.cos(tilt);
  const { r: R, h: H, ribs: N } = SHAPE;
  const apexY = -H * cosT;
  const step = (Math.PI * 2) / N;
  const items = [];

  for (let i = 0; i < N; i++) {
    const a = spin + i * step;
    const b = a + step;
    const m = a + step / 2;

    const x0 = R * Math.cos(a);
    const y0 = R * Math.sin(a) * sinT;
    const x2 = R * Math.cos(b);
    const y2 = R * Math.sin(b) * sinT;

    // the scallop is solved through a sag point on a circle of radius R*bulge
    const sx = R * SHAPE.bulge * Math.cos(m);
    const sy = R * SHAPE.bulge * Math.sin(m) * sinT + SHAPE.sag * cosT;
    const cx = 2 * sx - (x0 + x2) / 2;
    const cy = 2 * sy - (y0 + y2) / 2;

    const p = { x0, y0, x2, y2, cx, cy };

    items.push({
      d: `M 0 ${apexY.toFixed(2)} L ${x0.toFixed(2)} ${y0.toFixed(
        2
      )} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(
        2
      )} Z`,
      fill: shadeFor(m, sinT, cosT, pal),
      w: SHAPE.lineW,
      depth: Math.sin(m),
    });

    if (TASSEL.attach === 'fringe' && TASSEL.len > 0) {
      items.push({
        d: fringeD(p, a, step, sinT, cosT, swing, i),
        fill: null,
        w: TASSEL.lineW,
        depth: Math.sin(m) + 0.0001,
      });
    }
  }

  items.sort((p, q) => p.depth - q.depth);

  const knobY = apexY - SHAPE.knobRise;
  return {
    items,
    apexY,
    knobY,
    knobCY: knobY - SHAPE.knob,
    shaftEnd: apexY + H * cosT + SHAPE.shaft,
  };
}

/* Splay is proportional to how fast it is turning right now, in either
   direction, so the hem opens on the way in and drops as it settles. */
export function swingFor(rateRadPerSec, spin0) {
  if (!spin0) return 0;
  const revs = Math.abs(rateRadPerSec || 0) / (Math.PI * 2);
  return TASSEL.swing * Math.max(0, Math.min(1, revs / spin0));
}
