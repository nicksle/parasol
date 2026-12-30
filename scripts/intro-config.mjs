#!/usr/bin/env node
/* Port the intro animation between the geometry lab and the site.

   The lab (docs/parasol-lab.html) and the site share one source of truth,
   app/lib/introConfig.js. This moves it in both directions and refuses to
   install anything that would not load.

     npm run intro:copy    config -> clipboard, to paste into the lab
     npm run intro:apply   clipboard (or a file, or stdin) -> config
     npm run intro:check   the config on disk still loads and is complete

   `apply` never writes until the candidate has been imported as a real ES
   module and checked key by key, so a truncated paste fails loudly instead
   of landing a half-file on the site. It prints what changed and where the
   previous version was kept.                                              */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = path.join(ROOT, 'app/lib/introConfig.js');

/* Every key the intro reads, and how to show it. `deg` keys are stored in
   radians and reported in degrees, because that is how they are tuned. */
const SPEC = {
  SHAPE: { ribs: 'n', r: 'n', h: 'n', sag: 'n', bulge: 'n', shaft: 'n', knob: 'n', knobRise: 'n', lineW: 'n' },
  RISE: { tiltStart: 'deg', tiltRest: 'deg', lift: 'n', scale0: 'n', dur: 'n', spin0: 'n', spinTau: 'n', spinIdle: 'n' },
  WORD: { text: 's', start: 'n', dur: 'n', track: 'n', fill: 's' },
  ACT2: { start: 'n', dur: 'n', parasolTo: 'n', exitSpin: 'n' },
  TASSEL: { attach: 's', perGore: 'n', len: 'n', spread: 'deg', swing: 'deg', vary: 'n', lineW: 'n' },
  SHADE: { amount: 'n', lightAz: 'deg', lightEl: 'deg', inside: 'n', lit: 's', shadow: 's' },
  LOCKUP: { lift: 'n' },
  BACKDROP: { url: 's', start: 'n', dur: 'n', opacity: 'n', scale: 'n' },
  INK: { line: 's', field: 's' },
};
const LAYOUT_KEYS = ['viewportW', 'aspect', 'parasolScale', 'wordSize', 'wordYStart', 'wordYEnd', 'act2Margin'];

const DEG = new Set();
for (const [g, keys] of Object.entries(SPEC)) {
  for (const [k, kind] of Object.entries(keys)) if (kind === 'deg') DEG.add(`${g}.${k}`);
}

function die(msg) {
  console.error('\n  ' + msg + '\n');
  process.exit(1);
}

/* Import through a temporary .mjs copy: the config is a .js file in a repo
   without "type": "module", so importing it directly works but prints a
   reparse warning every run. The copy also cache-busts, so two loads in one
   run see two different files. */
async function loadText(text) {
  const tmp = path.join(os.tmpdir(), `introConfig.${process.pid}.${loadText.n = (loadText.n || 0) + 1}.mjs`);
  fs.writeFileSync(tmp, text);
  try {
    return await import(pathToFileURL(tmp).href);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

async function load(file) {
  return loadText(fs.readFileSync(file, 'utf8'));
}

function check(mod, where) {
  const problems = [];
  for (const [group, keys] of Object.entries(SPEC)) {
    const g = mod[group];
    if (!g || typeof g !== 'object') { problems.push(`${group} is missing`); continue; }
    for (const [k, kind] of Object.entries(keys)) {
      const v = g[k];
      if (kind === 's') {
        if (typeof v !== 'string' || !v) problems.push(`${group}.${k} is not a string`);
      } else if (typeof v !== 'number' || !Number.isFinite(v)) {
        problems.push(`${group}.${k} is not a number`);
      }
    }
  }
  if (typeof mod.BREAKPOINT !== 'number') problems.push('BREAKPOINT is missing');
  if (typeof mod.layoutFor !== 'function') problems.push('layoutFor is missing');
  if (!mod.LAYOUTS) problems.push('LAYOUTS is missing');
  else {
    for (const dv of ['desktop', 'mobile']) {
      const L = mod.LAYOUTS[dv];
      if (!L) { problems.push(`LAYOUTS.${dv} is missing`); continue; }
      for (const k of LAYOUT_KEYS) {
        if (typeof L[k] !== 'number' || !Number.isFinite(L[k])) problems.push(`LAYOUTS.${dv}.${k} is not a number`);
      }
    }
  }
  // the site's geometry only draws fringe tassels
  if (mod.TASSEL && mod.TASSEL.attach !== 'fringe') {
    problems.push(`TASSEL.attach is '${mod.TASSEL.attach}', but parasolGeometry.js only draws 'fringe'`);
  }
  if (problems.length) {
    die(`${where} is not a complete intro config:\n    - ` + problems.join('\n    - '));
  }
}

function flatten(mod) {
  const flat = {};
  for (const group of Object.keys(SPEC)) {
    for (const k of Object.keys(SPEC[group])) flat[`${group}.${k}`] = mod[group]?.[k];
  }
  for (const dv of ['desktop', 'mobile']) {
    for (const k of LAYOUT_KEYS) flat[`LAYOUTS.${dv}.${k}`] = mod.LAYOUTS?.[dv]?.[k];
  }
  flat.BREAKPOINT = mod.BREAKPOINT;
  return flat;
}

function show(key, v) {
  if (typeof v === 'number' && DEG.has(key)) return (v * 180 / Math.PI).toFixed(1) + '°';
  if (typeof v === 'number') return String(Math.round(v * 1e4) / 1e4);
  if (typeof v === 'string' && v.length > 46) return JSON.stringify(v.slice(0, 43) + '…');
  return JSON.stringify(v);
}

function diff(before, after) {
  const rows = [];
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const a = before[key], b = after[key];
    const same = typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : a === b;
    if (!same) rows.push([key, show(key, a), show(key, b)]);
  }
  return rows.sort((p, q) => p[0].localeCompare(q[0]));
}

function clipboardRead() {
  if (process.platform !== 'darwin') return null;
  const r = spawnSync('pbpaste', { encoding: 'utf8' });
  return r.status === 0 ? r.stdout : null;
}

function clipboardWrite(text) {
  if (process.platform !== 'darwin') return false;
  const r = spawnSync('pbcopy', { input: text });
  return r.status === 0;
}

function readStdin() {
  if (process.stdin.isTTY) return null;
  try {
    const s = fs.readFileSync(0, 'utf8');
    return s.trim() ? s : null;
  } catch { return null; }
}

/* ---------- commands ---------- */

async function cmdCheck() {
  const mod = await load(TARGET);
  check(mod, 'app/lib/introConfig.js');
  console.log('\n  app/lib/introConfig.js loads and is complete.\n');
}

async function cmdCopy() {
  const text = fs.readFileSync(TARGET, 'utf8');
  await cmdCheck();
  if (clipboardWrite(text)) {
    console.log('  Copied to the clipboard. In the lab: Port → From clipboard → Load into lab.\n');
  } else {
    process.stdout.write(text);
  }
}

async function cmdApply(arg) {
  let text = null;
  let source = '';

  if (arg) {
    if (!fs.existsSync(arg)) die(`No such file: ${arg}`);
    text = fs.readFileSync(arg, 'utf8');
    source = arg;
  } else {
    text = readStdin();
    source = 'stdin';
    if (!text) { text = clipboardRead(); source = 'the clipboard'; }
  }
  if (!text || !text.trim()) {
    die('Nothing to apply. Copy the config out of the lab first, or pass a file:\n' +
        '    node scripts/intro-config.mjs apply path/to/introConfig.js');
  }
  if (!/export\s+const\s+SHAPE\s*=/.test(text)) {
    die(`What came from ${source} is not an intro config — no \`export const SHAPE\` in it.\n` +
        '    Did you copy from the lab\'s Port panel?');
  }

  const before = await load(TARGET);
  check(before, 'the config already on disk');

  let after;
  try {
    after = await loadText(text);
  } catch (err) {
    die(`That will not load as a module, so it was not installed:\n    ${err.message}`);
  }
  check(after, `what came from ${source}`);

  const rows = diff(flatten(before), flatten(after));
  if (!rows.length && text === fs.readFileSync(TARGET, 'utf8')) {
    console.log('\n  Identical to what is already there. Nothing written.\n');
    return;
  }

  const backup = path.join(os.tmpdir(), `introConfig.${Date.now()}.js`);
  fs.copyFileSync(TARGET, backup);
  fs.writeFileSync(TARGET, text);

  console.log('\n  Wrote app/lib/introConfig.js');
  if (rows.length) {
    const w = Math.max(...rows.map((r) => r[0].length));
    const wa = Math.max(...rows.map((r) => r[1].length));
    console.log(`  ${rows.length} value${rows.length === 1 ? '' : 's'} changed:\n`);
    for (const [k, a, b] of rows) console.log(`    ${k.padEnd(w)}  ${a.padStart(wa)} → ${b}`);
  } else {
    console.log('  No values changed — comments or formatting only.');
  }
  console.log(`\n  Previous version: ${backup}`);
  console.log('  Now run: npm run verify\n');
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'copy') await cmdCopy();
else if (cmd === 'apply') await cmdApply(arg);
else if (cmd === 'check') await cmdCheck();
else die('Usage: intro-config.mjs copy | apply [file] | check');
