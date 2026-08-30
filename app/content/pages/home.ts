/* Placeholder copy. Palette and type are real; the words are stand-ins. */

import type { Door, Page } from "../types";
import { drinkMenu } from "../source";

/* PLACEHOLDER photography, all free under the Unsplash License and hotlinked,
 * the same way the old build did it. Swap `src` for the real shoot — the ratio
 * fields are what keep the layout from jumping, so update them together.
 *   brunch  Colin Michel                     unsplash.com/photos/rMXsuun3CuQ
 *   happy   David Todd McCarty               unsplash.com/photos/DQTlMrN-MiQ
 *   dinner  Ambitious Studio | Rick Barrett  unsplash.com/photos/4GNyMaoOV8c */
const SHOT = "https://images.unsplash.com/";
const OPTS = "auto=format&fit=crop&q=75";

export const DOORS: Door[] = [
  {
    slug: "brunch",
    name: "Brunch",
    when: "Sat & Sun · 10 – 2",
    line: "Eggs, a great deal of citrus, and the good bread while it lasts.",
    go: "See the brunch menu",
    image: {
      src: `${SHOT}photo-1621523133136-cea844f32bdf?${OPTS}`,
      alt: "A brunch table in morning light",
      width: 1600,
      height: 1067,
      credit: "Colin Michel",
    },
  },
  {
    slug: "happy-hour",
    name: "Happy Hour",
    when: "Tue – Fri · 4.30 – 6",
    line: "Half-price oysters and a short list of cold things, counter only.",
    go: "See what’s pouring",
    image: {
      src: `${SHOT}photo-1755633128332-269b5ccac6fd?${OPTS}`,
      alt: "Oysters and a glass at the counter",
      width: 1600,
      height: 1067,
      credit: "David Todd McCarty",
    },
  },
  {
    slug: "dinner",
    name: "Dinner",
    when: "Tue – Sat · from 5.30",
    line: "Five courses, written that afternoon and cooked over the fire.",
    go: "See the menu",
    image: {
      src: `${SHOT}photo-1706011465964-7a226eea129a?${OPTS}`,
      alt: "A dining room at dinner service",
      width: 1600,
      height: 1067,
      credit: "Ambitious Studio | Rick Barrett",
    },
  },
];

const ADDRESS = ["000 Street Name", "San Francisco, CA"];
const HOURS = ["Tue–Sat · 5–10pm", "Sun · 10am–2pm", "Mon · closed"];

export function home(): Page {
  return {
    slug: "home",
    path: "/",
    title: "Parasol — a California bistrobar in San Francisco",
    description:
      "A California bistrobar with a touch of the Mediterranean. Brunch on weekends, happy hour Tuesday to Friday, dinner Tuesday to Saturday.",
    intro: true,
    sections: [
      {
        kind: "hero",
        id: "hero",
        label: "Home",
        heading: "Parasol",
        tagline: "A California bistrobar with a touch of the Mediterranean",
        address: ADDRESS,
        hours: HOURS,
        links: [
          { label: "Reserve", to: "#reserve" },
          { label: "View our offerings", to: "#menu" },
        ],
      },
      {
        kind: "doorways",
        id: "join-us",
        label: "Join us",
        eyebrow: "01 — Join us for",
        heading: "Three ways in",
        doors: DOORS,
      },
      {
        kind: "prose",
        id: "about",
        label: "About",
        eyebrow: "02 — About",
        heading: "Placeholder headline about the restaurant.",
        body: [
          "Two or three sentences of copy go here. Enough to set the tone without saying much. Replace all of this later.",
        ],
      },
      {
        kind: "drinks",
        id: "menu",
        label: "Menu",
        eyebrow: "03 — Menu",
        heading: "Drinks",
        /* Forty-one drinks do not fit in a viewport. Under the old build the
           list scrolled inside the panel — a nested scroll container inside a
           snap container, which is the pattern the skeleton now warns about.
           This panel simply runs long instead, and drops
           `scroll-snap-stop: always` so a flick can carry through it. */
        tall: true,
        menu: drinkMenu(),
      },
      {
        kind: "facts",
        id: "visit",
        label: "Visit",
        eyebrow: "04 — Visit",
        heading: "Hours & location",
        columns: [
          { heading: "Hours", lines: HOURS },
          { heading: "Address", lines: ADDRESS },
        ],
      },
      {
        kind: "reserve",
        id: "reserve",
        label: "Reserve",
        eyebrow: "05 — Reserve",
        heading: "Book a table",
        cta: { label: "Reservations", href: "mailto:hello@parasol.example" },
        email: "hello@parasol.example",
      },
    ],
  };
}
