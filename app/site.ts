/* Where this site lives. Absolute URLs are not optional in OG tags — a
 * relative og:image is simply dropped by every unfurler, which is the failure
 * this whole prerendering exercise exists to avoid. */
export const SITE_URL = "https://nicksle.github.io/parasol";
export const SITE_NAME = "Parasol";

export function absolute(path: string): string {
  return new URL(path, `${SITE_URL}/`).toString();
}
