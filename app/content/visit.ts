/* Where, when and how. Every contact detail on the site comes from here: the
 * hero's corners, the Contact panel and the footer all read this file.
 *
 * Taken from parasolsf.com on 29 December 2026. The hours are the WINTER ones,
 * so they will change; the hours on each menu are in menus.ts and want
 * changing at the same time. */

export const ADDRESS = ["2298 Market Street", "San Francisco, CA"];

export const HOURS: [days: string, time: string][] = [
  ["Wed – Sat", "9am – 9pm"],
  ["Sunday", "9am – 8pm"],
  ["Mon – Tue", "Closed"],
];
/** The same, short enough for the corner of the hero. */
export const HOURS_SHORT = ["Wed–Sat · 9am–9pm", "Sun · 9am–8pm", "Mon–Tue · closed"];

export const EMAIL = "hello@parasolsf.com";

export const LINKS = {
  reserve: "https://www.opentable.com/r/parasol-at-cafe-flore-san-francisco",
  directions: "https://www.google.com/maps/dir/?api=1&destination=2298+Market+Street+San+Francisco+CA+94114",
  parties: "https://www.parasolsf.com/private-parties",
  gifts: "https://app.squareup.com/gift/MLFY27KZH618X/order",
  instagram: "https://www.instagram.com/parasolsf",
};
