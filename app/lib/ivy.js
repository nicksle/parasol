/* Ivy on the wordmark. Touch a letter and it climbs that letter.
 *
 * Three ideas hold this up:
 *
 * 1. The stems follow the letters' real outlines, traced from the font at
 *    runtime, and WIND: each one swings across the stroke in front, goes round
 *    the edge, and comes back behind. That needs two canvases with the SVG
 *    wordmark sandwiched between them (see Intro.jsx).
 * 2. One clock per letter runs 0 -> end and back. Everything — stem length, each
 *    leaf's wash and veins — is a pure function of that clock, so
 *    leaving a letter un-draws it exactly, from wherever it had got to.
 * 3. Leaves and vines are painted flat on a 2D canvas, then lib/pastel.js lays
 *    paper and paint texture over the result.
 *
 * No wheel, touch or key handlers; the pointer listeners are passive. The rAF
 * loop only exists while there is something on a letter. */

import { IVY, BUILD, GREENS, PAINTS } from './ivyConfig.js';
import { createPastel } from './pastel.js';
import { HERO } from './heroMotion.js';

let S;            // IVY, turned into the numbers the drawing code uses
let live = null;  // the ivy on screen, if any

const derive = (t, st) => {
  const v = Math.min(0.92, t.variance / 100), gap = 1 / t.leaves;
  return {
    reach: Array.from({ length: t.vines }, (_, i) => {
      const l = t.length * (i === 0 ? 1 : i === 1 ? 0.52 : 0.72);
      return [l * 0.86, l * 1.14];
    }),
    leafEvery: [gap * 0.74, gap * 1.26],
    leafSize: [t.size * (1 - v), t.size * (1 + v)],
    tipShrink: 1 - t.taper / 100,
    // asking for a lot of leaves is asking for them to overlap
    clear: Math.max(0.3, Math.min(1.1, 1.1 - (t.leaves - 6) * 0.08)),
    stemW: st.stemW * (t.thickness / 100),
    pitch: [0.88 / t.wraps, 1.12 / t.wraps],
    grow: t.grow, linger: t.linger,
  };
};
let rnd = Math.random, pinned = false;
const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* For the preview's control panel. The site itself only ever uses IVY. */
export const setStyle = (t) => {
  const paint = PAINTS[t.paint];
  S = { ...BUILD, ...paint, leaf: t.leaf, ...derive(t, paint) };
};
/** Every letter at once. The same seed gives the same plants, so moving a dial
 *  changes the ivy you are looking at instead of dealing a new one. */
export const showAll = (seed, instant) => live?.showAll(seed, instant);
export const pin = (on) => { pinned = on; live?.wake(); };

setStyle(IVY);

const TAU = Math.PI * 2;
const rand = (a, b) => a + rnd() * (b - a);
const pick = (a) => a[(rnd() * a.length) | 0];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const span = (v, a, b) => clamp01((v - a) / (b - a));
const hash = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v) - 0.5;
};

// how much bolder the plant is drawn on a small wordmark; 1 at desktop sizes
const bold = (em) => Math.max(1, Math.min(S.small, S.fullEm / em));

/* ── tracing a letter ─────────────────────────────────────────────────── */

const TRACE = 260; // px per em; plenty for a stem to follow

/* The outer outline of a glyph as points in ems from its origin, each with an
   inward normal and the thickness of the stroke at that point. */
function trace(ch, family) {
  const w = TRACE * 1.6, h = TRACE * 1.5, ox = TRACE * 0.3, oy = TRACE * 1.1;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.font = `400 ${TRACE}px ${family}`;
  c.fillText(ch, ox, oy);
  const px = c.getImageData(0, 0, w, h).data;
  const ink = (x, y) =>
    x >= 0 && y >= 0 && x < w && y < h && px[((y | 0) * w + (x | 0)) * 4 + 3] > 100;

  let start = null;
  for (let y = 0; y < h && !start; y++)
    for (let x = 0; x < w; x++) if (ink(x, y)) { start = [x, y]; break; }
  if (!start) return null;

  // Moore neighbourhood walk, clockwise
  const N = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const raw = [];
  let [x, y] = start, d = 6;
  do {
    raw.push([x, y]);
    let k = 0;
    for (; k < 8; k++) {
      const nd = (d + 6 + k) % 8;
      if (ink(x + N[nd][0], y + N[nd][1])) { d = nd; x += N[nd][0]; y += N[nd][1]; break; }
    }
    if (k === 8) break;
  } while ((x !== start[0] || y !== start[1]) && raw.length < 9000);

  // every third pixel, smoothed: serifs become bends a stem could take
  const n0 = raw.length, pts = [];
  for (let i = 0; i < n0; i += 3) {
    let sx = 0, sy = 0;
    for (let j = -6; j <= 6; j++) {
      const p = raw[(i + j + n0) % n0];
      sx += p[0];
      sy += p[1];
    }
    pts.push([sx / 13, sy / 13]);
  }

  const n = pts.length, cap = TRACE * 0.17;
  const out = pts.map((p, i) => {
    const a = pts[(i - 2 + n) % n], b = pts[(i + 2) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; // clockwise walk: inward
    let t = 3;
    while (t < cap && ink(p[0] + nx * t, p[1] + ny * t)) t++;
    return { x: (p[0] - ox) / TRACE, y: (p[1] - oy) / TRACE, nx, ny, t: t / TRACE };
  });
  // thickness jumps where strokes meet; a stem cannot
  return out.map((p, i) => {
    let s = 0;
    for (let j = -8; j <= 8; j++) s += out[(i + j + n) % n].t;
    return { ...p, t: s / 17 };
  });
}

/* ── one plant ────────────────────────────────────────────────────────── */

/* Leaf forms, after real ivies. `edge` is [control, end] per curve, one half of
   the leaf from the stalk round to the tip; the points stay points. `tips` are
   the basal, side and main lobes: brushstrokes and veins run out to them. */
const CLASSIC = [
  [[-0.2, 0.08], [-0.2, 0.44]], [[-0.04, 0.47], [0.04, 0.44]], [[0.14, 0.62], [0.34, 0.74]],
  [[0.38, 0.5], [0.47, 0.37]], [[0.76, 0.27], [1.04, 0]],
];
const LEAVES = {
  classic: { edge: CLASSIC, tips: [[-0.18, 0.42], [0.33, 0.72], [1.02, 0]] },
  heart: {
    size: 0.92, edge: [[[-0.2, 0.04], [-0.26, 0.3]], [[-0.26, 0.66], [0.12, 0.66]], [[0.48, 0.64], [0.72, 0.28]], [[0.84, 0.1], [1.06, 0]]],
    tips: [[-0.16, 0.4], [0.32, 0.56], [1, 0]],
  },
  birdsfoot: {
    size: 1.12, veins: 5, edge: [[[-0.12, 0.05], [-0.36, 0.4]], [[-0.06, 0.32], [0.08, 0.2]], [[0.18, 0.5], [0.44, 0.78]], [[0.42, 0.34], [0.44, 0.17]], [[0.84, 0.19], [1.32, 0]]],
    tips: [[-0.32, 0.36], [0.41, 0.72], [1.26, 0]],
  },
  boston: {
    size: 0.98, edge: [[[-0.2, 0.1], [-0.12, 0.36]], [[0.04, 0.66], [0.66, 0.84]], [[0.56, 0.56], [0.6, 0.36]], [[0.84, 0.26], [1.12, 0]]],
    tips: [[-0.06, 0.34], [0.6, 0.74], [1.06, 0]],
  },
  ruffled: { size: 1.05, frill: 0.085, edge: CLASSIC, tips: [[-0.18, 0.42], [0.33, 0.7], [1, 0]] },
  variegated: { size: 1.06, margin: '#dbe0a6', edge: CLASSIC, tips: [[-0.18, 0.42], [0.33, 0.72], [1.02, 0]] },
};
const FORMS = ['classic', 'classic', 'heart', 'birdsfoot', 'boston', 'variegated'];

function lobed(form, wide, skew, fine = 6) {
  const half = [], phase = rand(0, 6);
  if (form.frill) fine = 8;
  let [px, py] = [0.08, 0];
  for (const [[cx, cy], [x, y]] of form.edge) {
    for (let k = 0; k < fine; k++) {
      const t = k / fine, u = 1 - t;
      half.push([u * u * px + 2 * u * t * cx + t * t * x, u * u * py + 2 * u * t * cy + t * t * y]);
    }
    [px, py] = [x, y];
  }
  return [...half, [px, 0], ...half.slice(1).reverse().map(([x, y]) => [x, -y])]
    .map(([x, y], i) => {
      const f = form.frill ? 1 + form.frill * Math.sin(i * 1.32 + phase) : 1;
      return [0.25 + (x + skew * y - 0.25) * f, y * wide * f];
    });
}

function makeLeaf(p, size, dir) {
  const form = LEAVES[S.leaf === 'mixed' ? pick(FORMS) : S.leaf || 'classic'];
  size *= form.size || 1;
  const wide = rand(0.9, 1.08), skew = rand(-0.12, 0.12);
  const [body, light] = pick(GREENS.leaves);
  return {
    ...p, size, dir, body, light, pal: S.palettes && pick(S.palettes),
    seed: rand(0, 999),
    lit: rnd() < 0.5 ? 1 : -1,
    outline: lobed(form, wide, skew, 3), form,
    tips: form.tips.map(([x, y]) => [x, y * wide]),
    wide,
  };
}

function makeStem(outline, from, step, reach, em) {
  const n = outline.length, P = [], leaves = [];
  const pitch = rand(...S.pitch), ph = Math.PI * (rnd() < 0.5 ? 0 : 1);
  let len = 0, i = from, prev = null, nextLeaf = rand(0.02, 0.05), th = ph;

  while (len < reach && P.length < n) {
    const o = outline[((i % n) + n) % n];
    const drift = 1 + 0.35 * Math.sin(len * 9 + ph);
    const half = o.t / 2 + S.overhang * drift;
    const q = Math.cos(th);
    // q = +1 is the outer edge of the stroke, -1 the far side of it
    const off = o.t / 2 - q * half;
    const x = o.x + o.nx * off, y = o.y + o.ny * off;
    if (prev) {
      const d = Math.hypot(o.x - prev.x, o.y - prev.y);
      len += d;
      th += (d / pitch) * TAU * drift;
    }
    prev = o;
    P.push({ x: x * em, y: y * em, z: Math.sin(th), s: len });
    // leaves sprout where the stem is out at an edge, and lean away from the letter
    if (len > nextLeaf && Math.abs(q) > 0.45) {
      const out = Math.atan2(-o.ny * q, -o.nx * q);
      const along = Math.atan2(o.nx * -step, o.ny * step);
      const age = 1 - (1 - S.tipShrink) * (len / reach);
      const lean = Math.atan2(Math.sin(along - out), Math.cos(along - out));
      leaves.push(makeLeaf(
        { i: P.length - 1, z: Math.sin(th) },
        rand(...S.leafSize) * age * em * bold(em),
        out + lean * rand(0.05, 0.4) + rand(-0.35, 0.35),
      ));
      nextLeaf = len + rand(...S.leafEvery) * bold(em);
    }
    i += step;
  }

  // let go of the letter and curl
  const m = P.length;
  if (m > 3) {
    const a = P[m - 3], b = P[m - 1], curl = rnd() < 0.5 ? 1 : -1;
    let ang = Math.atan2(b.y - a.y, b.x - a.x), { x, y } = b;
    const st = 0.0105 * em;
    for (let k = 0; k < 13; k++) {
      ang += curl * (0.04 + 0.034 * k);
      x += Math.cos(ang) * st;
      y += Math.sin(ang) * st;
      P.push({ x, y, z: b.z, s: len + k * 0.0105 });
    }
  }
  return { P, leaves, seed: rand(0, 999), total: P[P.length - 1].s };
}

const ease = (q) => 1 - Math.pow(1 - q, 1.8);
const unease = (g) => 1 - Math.pow(1 - g, 1 / 1.8);

function makePlant(outline, at, em) {
  let from = 0, best = Infinity;
  outline.forEach((o, i) => {
    const d = Math.hypot(o.x - at[0], o.y - at[1]);
    if (d < best) { best = d; from = i; }
  });
  const flip = rnd() < 0.5 ? 1 : -1;
  const stems = S.reach.map((r, k) =>
    makeStem(outline, from, k ? -flip : flip, rand(...r), em));
  // no pile-ups: a leaf that would sit on one already there is not drawn
  if (S.clear) {
    const kept = [];
    for (const st of stems)
      st.leaves = st.leaves.filter((l) => {
        const p = st.P[l.i], x = p.x + Math.cos(l.dir) * l.size * 0.75, y = p.y + Math.sin(l.dir) * l.size * 0.75;
        if (kept.some((o) => Math.hypot(o.x - x, o.y - y) < ((o.r + l.size) / 2) * S.clear)) return false;
        return kept.push({ x, y, r: l.size });
      });
  }
  let end = S.grow;
  for (const st of stems)
    for (const l of st.leaves) {
      l.t0 = unease(clamp01(st.P[l.i].s / st.total)) * S.grow;
      end = Math.max(end, l.t0 + S.leafDraw);
    }
  return { stems, end, clock: 0 };
}

/* ── drawing ──────────────────────────────────────────────────────────── */

/* One pull of the pastel: a wide light pass, then narrower and heavier, each
   wandering a little on its own. `upto` draws the first part of it. */
function pull(c, pts, w, color, press, seed, wob, upto = 1) {
  const last = (pts.length - 1) * upto;
  if (last <= 0.05) return;
  c.strokeStyle = color;
  for (let p = 0; p < 3; p++) {
    c.globalAlpha = press * (p === 0 ? 0.3 : p === 1 ? 0.45 : 0.6);
    c.lineWidth = w * (p === 0 ? 1.5 : p === 1 ? 1 : 0.55);
    c.beginPath();
    for (let j = 0; j <= Math.ceil(last); j++) {
      let [x, y] = pts[j];
      if (j > last) {
        const f = last - j + 1, q = pts[j - 1];
        x = q[0] + (x - q[0]) * f;
        y = q[1] + (y - q[1]) * f;
      }
      x += hash(seed + j * 1.7 + p * 31) * wob;
      y += hash(seed + j * 2.3 + p * 47) * wob;
      if (j) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
  }
}

function drawLeaf(c, st, l, age, em, boil) {
  const k = age / S.leafDraw;
  if (k <= 0) return;
  const p = st.P[l.i], L = l.size, wob = S.wobble * em * 1.6, seed = l.seed + boil * 13;
  const stalk = L * 0.34;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(l.dir);
  pull(c, [[0, 0], [stalk * 0.5, l.lit * L * 0.05], [stalk, 0]], L * 0.075, GREENS.stem[1], 0.9, seed, wob, span(k, 0, 0.12));
  c.translate(stalk * 0.92, 0);

  const pts = l.outline.map(([x, y]) => [x * L, y * L]);
  const fill = span(k, 0.22, 0.86);
  if (fill > 0) {
    c.save();
    c.beginPath();
    const o = S.loose;
    pts.forEach(([x, y], i) => c.lineTo(
      x * o - L * 0.05 + hash(l.seed + i * 5) * L * 0.12,
      y * o + hash(l.seed + i * 9) * L * 0.12,
    ));
    c.closePath();
    // a rubbed-in ground, so the scribble has something to sit on
    c.fillStyle = l.form.margin || l.body;
    c.globalAlpha = (l.form.margin ? 1.9 : 1) * S.press * 0.5 * span(fill, 0, 0.6);
    c.fill();
    c.clip();
    const zig = (x0, x1, n, y0, y1, s) =>
      Array.from({ length: n + 1 }, (_, i) => [
        (x0 + ((x1 - x0) * i) / n + hash(l.seed + i + s) * 0.05) * L,
        (i % 2 ? y0 : y1) * L + hash(l.seed + i * 3 + s) * L * 0.08,
      ]);
    if (l.form.margin) {
      pull(c, zig(-0.26, 1.1, 14, -0.84, 0.84, 20), L * 0.085, l.form.margin, S.press, seed + 6, wob, span(fill, 0, 0.5));
      c.beginPath();
      pts.forEach(([x, y], i) => {
        const f = 0.68 + hash(l.seed + i * 2.7) * 0.22;
        c.lineTo(L * 0.2 + (x - L * 0.2) * f, y * f);
      });
      c.closePath();
      c.fillStyle = l.body;
      c.globalAlpha = 0.85 * span(fill, 0.1, 0.6);
      c.fill();
      c.clip();
    }
    pull(c, zig(-0.36, l.tips[2][0] + 0.08, 14, -0.84, 0.84, 0), L * 0.085, l.body, S.press, seed + 5, wob, span(fill, 0, 0.7));
    // the side the light is on
    const a = 0.04 * l.lit, b = 0.76 * l.lit;
    pull(c, zig(-0.05, 0.95, 11, a, b, 50), L * 0.075, l.light, S.press * 1.15, seed + 9, wob, span(fill, 0.45, 1));
    c.restore();
  }
  pull(c, pts, L * 0.052, GREENS.edge, 0.62, seed + 2, wob, span(k, 0.06, 0.5));

  const v = span(k, 0.8, 1);
  if (v > 0) {
    for (const [x, y] of veinsOf(l))
      pull(c, [[0.05 * L, 0], [x * 0.5 * L, y * 0.42 * L], [x * L, y * L]], L * 0.042, GREENS.vein, 0.7, seed + x + y, wob * 0.7, v);
  }
  c.restore();
}

/* ── paint ────────────────────────────────────────────────────────────── */

// a line through `pts`, or the first part of it
const path = (c, pts, upto = 1) => {
  const last = Math.max(1, Math.round((pts.length - 1) * upto));
  c.beginPath();
  for (let j = 0; j <= last; j++) c.lineTo(pts[j][0], pts[j][1]);
};

const rgb = (h) => h[0] === 'r' ? h.slice(4, -1).split(',').map(Number) : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const tint = (a, b, t) => {
  const A = rgb(a), B = rgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp01(t))).join()})`;
};

/* A loaded brush: a bundle of hairs, each its own shade between two colours and
   each leaving the surface at its own moment. `dry` drops hairs out. */
function brush(c, pts, w, from, to, seed, { upto = 1, hairs = 8, dry = 0, blunt = false } = {}) {
  const n = pts.length;
  if (upto <= 0.02) return;
  c.lineWidth = (w / hairs) * 1.75;
  for (let h = 0; h < hairs; h++) {
    const r = hash(seed + h * 3.1) + 0.5;
    const side = hairs > 1 ? (h / (hairs - 1)) * 2 - 1 : 0;
    const off = (side * w) / 2;
    const last = (n - 1) * Math.min(upto, 1) * (blunt ? 1 : 1 - r * 0.16 - side * side * 0.12);
    c.strokeStyle = tint(from, to, r * 0.75 + (1 - side) * 0.16);
    c.beginPath();
    let pen = false;
    for (let j = 0; j <= last; j++) {
      const p = pts[j], a = pts[Math.max(0, j - 1)], b = pts[Math.min(n - 1, j + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      if (dry && hash(seed + h * 7 + Math.floor(j / 3) * 1.9) + 0.5 < dry * (0.4 + j / n)) { pen = false; continue; }
      const x = p[0] - ((b[1] - a[1]) / l) * off, y = p[1] + ((b[0] - a[0]) / l) * off;
      if (pen) c.lineTo(x, y);
      else c.moveTo(x, y);
      pen = true;
    }
    c.stroke();
  }
}
const arc = (x0, y0, x1, y1, bend, L, n = 14) =>
  Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1), u = 4 * t * (1 - t) * bend;
    return [(x0 + (x1 - x0) * t - (y1 - y0) * u) * L, (y0 + (y1 - y0) * t + (x1 - x0) * u) * L];
  });

const veinsOf = ({ tips: [b, s, m], form }) => [
  [m[0] * 0.78, 0], [s[0] * 0.84, s[1] * 0.72], [s[0] * 0.84, -s[1] * 0.72],
  ...(form.veins === 5 ? [[b[0] * 0.75, b[1] * 0.75], [b[0] * 0.75, -b[1] * 0.75]] : []),
];

function drawPaintLeaf(c, st, l, age, em) {
  const k = clamp01(age / S.leafDraw);
  if (k <= 0) return;
  const p = st.P[l.i], L = l.size, sd = l.seed, stalk = L * 0.3, [tb, ts, tm] = l.tips;
  const [deep, mid, light, glint] = l.pal;
  const water = S.paint === 'water', oil = S.paint === 'oil';
  c.save();
  c.globalAlpha = 1;
  c.translate(p.x, p.y);
  c.rotate(l.dir);
  c.strokeStyle = S.stems[1];
  c.lineWidth = L * 0.085;
  path(c, arc(0, 0, 0.36, 0, 0.12 * l.lit, L), span(k, 0, 0.15));
  c.stroke();
  c.translate(stalk, 0);

  const pts = l.outline.map(([x, y], i) => [
    (x * S.loose + hash(sd + i * 5) * 0.035) * L, (y * S.loose + hash(sd + i * 9) * 0.035) * L,
  ]);
  path(c, pts);
  c.closePath();
  c.clip();
  // the paint arrives from the stalk outward
  const R = L * 1.35 * ease(span(k, 0.08, water ? 0.75 : 0.5));
  const disc = (x, y, r, color, a) => {
    if (r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r), q = rgb(color).join();
    g.addColorStop(0, `rgba(${q},${a})`);
    g.addColorStop(0.55, `rgba(${q},${a * 0.72})`);
    g.addColorStop(1, `rgba(${q},0)`);
    c.fillStyle = g;
    c.fillRect(-L, -L, L * 3, L * 2);
  };
  c.beginPath();
  c.arc(0, 0, Math.max(0.01, R), 0, TAU);
  c.fillStyle = l.form.margin || (water ? mid : deep);
  c.fill();
  c.save();
  c.clip();
  // a variegated leaf: pale at the margin, the green held inside a ragged line
  const inner = l.form.margin
    ? pts.map(([x, y], i) => {
        const f = 0.7 + hash(sd + i * 2.7) * 0.2;
        return [L * 0.2 + (x - L * 0.2) * f, y * f];
      })
    : pts;
  if (l.form.margin) {
    c.strokeStyle = mid;
    c.lineWidth = L * 0.07;
    c.globalAlpha = 0.55;
    path(c, pts);
    c.closePath();
    c.stroke();
    c.globalAlpha = 1;
    path(c, inner);
    c.closePath();
    c.clip();
    c.beginPath();
    c.arc(0, 0, Math.max(0.01, R), 0, TAU);
    c.fillStyle = water ? mid : deep;
    c.fill();
  }

  if (water) {
    // wet into wet: a pale pool, a dark one, and a drop of another colour
    const s = l.lit, grow = span(k, 0.2, 0.9);
    disc(0.42 * L, 0.3 * s * L, 0.62 * L * grow, light, 1);
    disc(0.02 * L, -0.34 * s * L, 0.55 * L * grow, deep, 0.8);
    disc((0.55 + hash(sd) * 0.6) * L, -0.12 * s * L, 0.4 * L * grow, glint, 0.75);
    disc(0.3 * L, 0.5 * s * L, 0.2 * L * grow, '#eef2cf', 0.55);
    // pigment collects where the wash stops
    c.strokeStyle = deep;
    for (const [w, a] of [[0.2, 0.16], [0.1, 0.28], [0.045, 0.5]]) {
      c.lineWidth = w * L;
      c.globalAlpha = a * span(k, 0.55, 1);
      path(c, inner);
      c.closePath();
      c.stroke();
    }
  } else {
    // strokes follow the lobes out from the stalk, darker side first
    const tips = [[tb[0], -tb[1]], tb, [ts[0], -ts[1]], ts, tm];
    let at = 0.2;
    if (oil) {
      /* Dabs, not outlines: short loaded strokes fanned out from the stalk, dark
         ones first, each a slightly different mix, the lit side warmer. */
      const N = 24;
      for (let i = 0; i < N; i++) {
        const [x, y] = tips[i % 5], h = (n) => hash(sd + i * 4.7 + n) + 0.5;
        const t = 0.12 + h(1) * 0.62, a = Math.atan2(y, x) + (h(2) - 0.5) * 0.7;
        const side = (h(3) - 0.5) * 0.3, len = 0.2 + h(4) * 0.2, late = i / N;
        const bx = x * t - Math.sin(a) * side, by = y * t + Math.cos(a) * side;
        const warm = clamp01(0.38 + by * l.lit * 0.75 + (h(5) - 0.5) * 0.55 + (late - 0.5) * 0.35);
        const from = warm < 0.5 ? tint(deep, mid, warm * 2) : tint(mid, light, warm * 2 - 1);
        const to = warm < 0.5 ? tint(deep, mid, warm * 2 + 0.45) : tint(mid, light, warm * 2 - 0.6);
        brush(c, arc(bx, by, bx + Math.cos(a) * len, by + Math.sin(a) * len, (h(6) - 0.5) * 0.3, L, 7),
          L * (0.13 + h(7) * 0.07), from, to, sd + i, { upto: span(k, 0.2 + late * 0.5, 0.32 + late * 0.5), hairs: 4 });
      }
    } else tips.forEach(([x, y], i) => {
      for (const side of [-l.lit, l.lit]) {
        const lit = side === l.lit, d = side * (i === 4 ? 0.13 : 0.085), len = Math.hypot(x, y);
        const nx = (-y / len) * d, ny = (x / len) * d;
        brush(c, arc(0.05 + nx * 0.7, ny * 0.7, x * 0.93 + nx * 0.35, y * 0.93 + ny * 0.35, 0.1 * side, L),
          L * 0.2, lit ? mid : tint(deep, mid, 0.5), lit ? light : mid, sd + i * 11 + side,
          { upto: span(k, at, at + 0.3), hairs: 4, blunt: true });
        at += 0.045;
      }
    });
    // last, the light: loaded and thick in oil, dragged nearly dry in acrylic
    for (const [x, y, z] of [[tm[0] * 0.84, 0.07 * l.lit, 0], [ts[0], ts[1] * 0.7 * l.lit, 1], [ts[0] * 0.6, -ts[1] * 0.58 * l.lit, 2]])
      brush(c, arc(x * 0.42, y * 0.42 + 0.05 * l.lit, x, y, 0.08 * l.lit, L), L * (oil ? 0.085 : 0.12),
        light, glint, sd + 60 + z, { upto: span(k, 0.68 + z * 0.06, 0.88 + z * 0.06), hairs: oil ? 3 : 6, dry: oil ? 0 : 0.62 });
  }
  c.restore();

  const v = span(k, 0.78, 1);
  if (v > 0) {
    c.strokeStyle = water ? '#e3edc0' : glint;
    c.globalAlpha = water ? 0.6 : oil ? 0.6 : 0.9;
    for (const [x, y] of veinsOf(l)) {
      c.lineWidth = L * 0.03;
      path(c, arc(0.05, 0, x, y, 0.04, L), v);
      c.stroke();
    }
  }
  c.restore();
}

function drawPainted(c, plant, em, front) {
  const g = ease(clamp01(plant.clock / S.grow)), w = S.stemW * em * bold(em);
  const [deep, mid, light, glint] = S.stems;
  c.globalAlpha = 1;
  for (const st of plant.stems) {
    const runs = [];
    let run = null;
    for (const p of st.P) {
      if (p.s > g * st.total) break;
      if (p.z >= 0 !== front) { run = null; continue; }
      if (!run) runs.push((run = []));
      run.push([p.x, p.y]);
    }
    for (const r of runs) {
      if (r.length < 2) continue;
      if (front) {
        c.strokeStyle = S.shadow;
        c.lineWidth = w * 1.1;
        path(c, r.map(([x, y]) => [x + w * 0.55, y + w * 0.65]));
        c.stroke();
      }
      const line = (color, width, off, a = 1) => {
        c.globalAlpha = a;
        c.strokeStyle = color;
        c.lineWidth = width;
        path(c, r.map(([x, y]) => [x + off, y + off]));
        c.stroke();
        c.globalAlpha = 1;
      };
      if (S.paint === 'water') {
        line(deep, w, 0);
        line(mid, w * 0.72, 0);
        line(light, w * 0.34, -w * 0.08, 0.7);
      } else if (S.paint === 'oil') {
        line(deep, w * 1.05, 0);
        // laid on in overlapping pulls, no two mixed quite the same
        for (let j = 0; j < r.length - 1; j += 9) {
          const h = hash(st.seed + j) + 0.5;
          brush(c, r.slice(j, j + 14), w * 0.88, tint(mid, light, h * 0.5 - 0.1), tint(mid, light, 0.35 + h * 0.6), st.seed + j, { hairs: 5 });
        }
        brush(c, r.map(([x, y]) => [x - w * 0.22, y - w * 0.24]), w * 0.2, light, glint, st.seed, { hairs: 2, dry: 0.55, blunt: true });
      } else {
        line(deep, w, 0);
        line(mid, w * 0.72, -w * 0.12);
        brush(c, r.map(([x, y]) => [x - w * 0.2, y - w * 0.22]), w * 0.3, light, glint, st.seed, { hairs: 3, dry: 0.5, blunt: true });
      }
    }
  }
  for (const st of plant.stems)
    for (const l of st.leaves)
      if (l.z > -0.55 === front) drawPaintLeaf(c, st, l, plant.clock - l.t0, em);
}

function drawPlant(c, plant, em, front, boil) {
  if (S.paint) return drawPainted(c, plant, em, front);
  const g = ease(clamp01(plant.clock / S.grow));
  for (const st of plant.stems) {
    const upto = g * st.total, wob = S.wobble * em * 0.45;
    let run = [];
    const flush = (at) => {
      if (run.length > 1) {
        const w = S.stemW * em * bold(em) * (1 - 0.45 * (at / st.total));
        const seed = st.seed + boil * 7 + Math.round(at * 200);
        // its shadow on the letter is what makes the vine read as wrapped round it
        if (S.shadow && front) pull(c, run.map(([x, y]) => [x + w * 0.55, y + w * 0.6]), w, S.shadow, 0.34, seed + 1, wob);
        pull(c, run, w, GREENS.stem[0], 1, seed, wob);
        pull(c, run.map(([x, y]) => [x - w * 0.22, y - w * 0.25]), w * 0.4, GREENS.stem[1], 0.8, seed + 3, wob);
      }
      run = [];
    };
    for (let j = 0; j < st.P.length && st.P[j].s <= upto; j++) {
      const p = st.P[j];
      if (p.z >= 0 !== front) { flush(p.s); continue; }
      run.push([p.x, p.y]);
      if (run.length > 14) {
        const keep = run[run.length - 1];
        flush(p.s);
        run.push(keep);
      }
    }
    flush(upto);
  }
  for (const st of plant.stems)
    for (const l of st.leaves)
      if (l.z > -0.55 === front) drawLeaf(c, st, l, plant.clock - l.t0, em, boil);
}

/* ── the live thing ───────────────────────────────────────────────────── */

/* `zone` is the part of the page whose pointer it answers to. `keep` is letters
   that grow by themselves and stay grown.

   A touch screen has no hover to grow anything with, and nobody taps a wordmark
   to see what happens. So there it runs by itself, each time the name comes into
   view: along it from first letter to last, a rest, and away in the same order. */
export function createIvy({ word, back, front, zone = '.page--hero', keep }) {
  const touch = window.matchMedia('(hover: none)').matches;
  if (touch) keep = [...word.textContent].map((_, i) => i);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const passes = touch && !still;
  const source = document.createElement('canvas');
  const ctx = source.getContext('2d');
  const family = getComputedStyle(word).fontFamily;
  const outlines = new Map();
  let pastel = null;
  let letters = [], em = 0, dpr = 1, box = null, raf = 0, last = 0, tick = -1;

  /* Where the letters actually landed. The wordmark's size is solved at runtime
     inside the SVG, so this asks the SVG rather than repeating the sum. */
  const measure = () => {
    const m = word.getScreenCTM();
    if (!m) return;
    em = parseFloat(word.getAttribute('font-size')) * m.a;
    // measured against the layer, not the window: the layer scrolls
    const o = front.parentElement.getBoundingClientRect();
    const at = (p) => {
      const q = p.matrixTransform(m);
      return { x: q.x - o.left, y: q.y - o.top };
    };
    letters = [...word.textContent].map((ch, i) => {
      const a = at(word.getStartPositionOfChar(i)), b = at(word.getEndPositionOfChar(i));
      return { ch, x: a.x, y: a.y, x1: b.x, plant: null, seen: 0, on: false };
    });
    const pad = em * 0.42, L = letters[0], R = letters[letters.length - 1];
    const left = Math.max(0, L.x - pad), right = Math.min(window.innerWidth, R.x1 + pad);
    // from the word's own baseline, not the letters': those lift as the hero leaves
    const base = at(new DOMPoint(0, +word.getAttribute('y'))).y, lift = em * HERO.letterLift;
    box = { x: left, y: base - em * 0.72 - pad - lift, w: right - left, h: em * 0.72 + pad * 2 + lift };
    dpr = Math.min(window.devicePixelRatio || 1, S.sharp * bold(em), 2600 / box.w);
    for (const cv of [source, back, front]) {
      cv.width = Math.round(box.w * dpr);
      cv.height = Math.round(box.h * dpr);
    }
    for (const cv of [back, front])
      cv.style.cssText = `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`;
  };

  // keep each plant on its letter while the letters peel away
  const follow = () => {
    const m = word.getScreenCTM(), top = front.parentElement.getBoundingClientRect().top;
    let moved = false;
    letters.forEach((l, i) => {
      const y = word.getStartPositionOfChar(i).matrixTransform(m).y - top;
      if (Math.abs(y - l.y) > 0.05) moved = true;
      l.y = y;
    });
    return moved;
  };

  const paint = (boil) => {
    pastel ??= createPastel();
    for (const cv of [back, front]) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, source.width, source.height);
      ctx.lineCap = ctx.lineJoin = 'round';
      for (const l of letters) {
        if (!l.plant) continue;
        ctx.setTransform(dpr, 0, 0, dpr, (l.x - box.x) * dpr, (l.y - box.y) * dpr);
        drawPlant(ctx, l.plant, em, cv === front, boil);
      }
      pastel.press(source, cv, dpr / bold(em), S.texture);
    }
  };

  const frame = (now) => {
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    let moving = false, any = false;
    for (const l of letters) {
      const p = l.plant;
      if (!p) continue;
      any = true;
      if (l.from > now) continue; // its turn in the run has not come
      const up = l.on || (l.keep && !(l.until && l.until < now)) || (pinned && !keep) || now - l.seen < S.linger * 1000;
      const was = p.clock;
      p.clock = still ? (up ? p.end : 0)
        : Math.max(0, Math.min(p.end, p.clock + (up ? dt : -dt * (passes ? S.leave : S.retreat))));
      if (p.clock !== was) moving = true;
      if (p.clock === 0 && !up) l.plant = null;
    }
    any = letters.some((l) => l.plant);
    const boil = still || S.paint ? 0 : Math.floor((now / 1000) * S.boil) % 4;
    const t = moving ? Math.floor((now / 1000) * S.fps) : -2 - boil;
    const moved = follow();
    if (moved || t !== tick || !any) {
      tick = t;
      paint(boil);
    }
    // a letter that keeps its ivy needs no more frames once it is grown
    const busy = keep ? moving || moved || letters.some((l) => l.plant && (l.until || !l.keep || l.plant.clock < l.plant.end)) : any;
    raf = busy ? requestAnimationFrame(frame) : 0;
  };

  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const release = () => {
    const now = performance.now();
    for (const l of letters) if (l.on) { l.on = false; l.seen = now; }
  };

  const onPoint = (e) => {
    // only the hero itself — not a panel that has scrolled up over it
    const hero = e.target instanceof Element && e.target.closest(zone);
    const o = front.parentElement.getBoundingClientRect();
    const x = e.clientX - o.left, y = e.clientY - o.top;
    const i = hero
      ? letters.findIndex((l) => x >= l.x && x < l.x1 && y > l.y - em * 0.8 && y < l.y + em * 0.08)
      : -1;
    if (letters[i]?.on) return;
    release();
    if (i < 0) return;
    const l = letters[i];
    l.on = true;
    if (!l.plant) {
      if (!outlines.has(l.ch)) outlines.set(l.ch, trace(l.ch, family));
      const o = outlines.get(l.ch);
      if (!o) return;
      l.plant = makePlant(o, [(x - l.x) / em, (y - l.y) / em], em);
    }
    wake();
  };
  /* A tap is over long before a plant is: let it finish drawing, then linger. */
  const onEnd = (e) => {
    if (e.pointerType === 'mouse') return;
    const held = letters.filter((l) => l.on);
    release();
    for (const l of held) if (l.plant) l.seen += Math.max(0, l.plant.end - l.plant.clock) * 1000;
  };

  let settle = 0;
  const onResize = () => {
    cancelAnimationFrame(settle);
    // a frame later: Intro redraws the wordmark for the new window first
    settle = requestAnimationFrame(() => requestAnimationFrame(() => {
      const was = letters, size = em;
      measure();
      // an address bar sliding away changes the window but not the word
      if (Math.abs(em - size) < 1) letters = letters.map((l, i) => ({ ...was[i], x: l.x, y: l.y, x1: l.x1 }));
      else if (keep && !passes) me.showAll(3, true);
      tick = -1;
      if (letters.some((l) => l.plant)) wake();
    }));
  };

  const passive = { passive: true };
  const events = [
    [window, 'pointermove', onPoint], [window, 'pointerdown', onPoint],
    [window, 'pointerup', onEnd], [window, 'pointercancel', onEnd],
    [document.documentElement, 'pointerleave', release], [window, 'scroll', release],
    // the hero's letters lift as it leaves, and kept ivy has to go with them
    [window, 'scroll', () => keep && letters.some((l) => l.plant) && wake()],
    [window, 'resize', onResize],
  ];
  for (const [el, type, fn] of events) el.addEventListener(type, fn, passive);
  measure();
  const me = {
    wake,
    showAll(seed = 1, instant = false) {
      letters.forEach((l, i) => {
        if (keep && !(l.keep = keep.includes(i))) return;
        if (!outlines.has(l.ch)) outlines.set(l.ch, trace(l.ch, family));
        rnd = seeded(seed * 97 + i * 1013);
        // on the run each starts at its foot, so the whole thing travels
        l.plant = makePlant(outlines.get(l.ch), touch ? [rand(0, 0.2), -rand(0, 0.12)] : [rand(0, 0.6), -rand(0, 0.7)], em);
        l.from = passes ? performance.now() + 400 + i * S.cascade * 1000 : 0;
        l.until = passes ? l.from + (l.plant.end + S.rest) * 1000 : 0;
        rnd = Math.random;
        l.plant.clock = instant || still ? l.plant.end : 0;
        l.seen = performance.now();
      });
      tick = -1;
      wake();
    },
  };
  const io = passes && new IntersectionObserver(
    ([e]) => e.isIntersecting && !letters.some((l) => l.plant) && me.showAll(3),
    { threshold: 0.6 },
  );
  if (io) io.observe(front.parentElement);
  else if (keep) me.showAll(3);
  if (zone === '.page--hero') live = me;
  return () => {
    if (io) io.disconnect();
    if (live === me) live = null;
    for (const [el, type, fn] of events) el.removeEventListener(type, fn);
    cancelAnimationFrame(raf);
    cancelAnimationFrame(settle);
    for (const cv of [back, front]) cv.width = cv.height = 0;
    pastel?.dispose();
  };
}
