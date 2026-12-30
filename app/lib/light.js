/* Day and night.
 *
 * The hero is light while the sun is up over the restaurant and dark once it has
 * set. San Francisco's sun, not the visitor's: someone looking from New York at
 * 6pm sees the room as it is right now. Worked out from the date, so it moves
 * with the year (about 5pm in December, 8.30 in June) with nothing to maintain.
 *
 * ?light=day or ?light=night on the address overrides it, for looking at one. */

import { INK, SHADE, WORD, BACKDROP } from './introConfig.js';

const img = (name) => `${import.meta.env.BASE_URL}img/${name}.jpg`;

/* What the intro's drawing needs. Everything else is CSS: see html[data-light]
   in tokens.css. `field` must be the same value as --field there — the canopy's
   panels are filled with it to hide the ribs behind them. */
export const PALETTES = {
  night: {
    line: INK.line, field: INK.field, lit: SHADE.lit, shadow: SHADE.shadow, shade: SHADE.amount,
    word: WORD.fill, photo: BACKDROP.url, photoOpacity: BACKDROP.opacity,
  },
  day: {
    line: '#8A6A2E', field: '#F0E9D8', lit: '#FFFDF6', shadow: '#CDBF98', shade: 0.6,
    word: '#123A2C', photo: img('room-glasshouse-1067'), photoOpacity: 1,
  },
};

/** Is the sun up over Market and Noe? The standard sunrise equation, good to a
 *  minute or two. Self-contained on purpose: root.tsx prints this function into
 *  the page's <head> so the choice is made before anything is painted.
 *  `late` keeps the day going that many minutes past sunset. */
export function sunIsUp(ms, late = 0) {
  const r = Math.PI / 180, west = 122.4335 / 360, lat = 37.7643 * r;
  const days = ms / 864e5 + 2440587.5 - 2451545.0009;
  const noon = Math.round(days - west) + west;
  const m = (357.5291 + 0.98560028 * noon) * r;
  const sun = m + (1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m)) * r + 282.9372 * r;
  const transit = noon + 0.0053 * Math.sin(m) - 0.0069 * Math.sin(2 * sun);
  const tilt = Math.asin(Math.sin(sun) * Math.sin(23.44 * r));
  const half = Math.acos((Math.sin(-0.83 * r) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt))) / r / 360;
  return days > transit - half && days < transit + half + late / 1440;
}

const forced = () => new URLSearchParams(window.location.search).get('light');

export const getLight = () => (document.documentElement.dataset.light === 'day' ? 'day' : 'night');

export function setLight(light) {
  if (getLight() === light && document.documentElement.dataset.light) return;
  document.documentElement.dataset.light = light;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PALETTES[light].field);
  window.dispatchEvent(new Event('lightchange'));
}

/** Calls fn whenever the light changes, and changes it when the sun does, so a
 *  page left open through sunset gets dark with the room. */
export function watchLight(fn) {
  const check = () => {
    if (!forced() && !document.documentElement.dataset.lightHeld) setLight(sunIsUp(Date.now()) ? 'day' : 'night');
  };
  const timer = setInterval(check, 60000);
  window.addEventListener('lightchange', fn);
  document.addEventListener('visibilitychange', check);
  return () => {
    clearInterval(timer);
    window.removeEventListener('lightchange', fn);
    document.removeEventListener('visibilitychange', check);
  };
}
