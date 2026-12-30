/* Where this site lives. Absolute URLs are not optional in OG tags — a
 * relative og:image is simply dropped by every unfurler, which is the failure
 * this whole prerendering exercise exists to avoid. */
export const SITE_URL = "https://nicksle.github.io/parasol";
export const SITE_NAME = "Parasol";

/* Parasol's own site is parasolsf.com. Until this one replaces it, it asks
 * search engines to leave it alone, so nobody looking for a table finds two.
 * Set to true on the day it takes over (and SITE_URL with it). */
export const INDEXED = false;

export function absolute(path: string): string {
  return new URL(path, `${SITE_URL}/`).toString();
}
