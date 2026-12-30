/* The three doorways off the home page.
 *
 * These are routes rather than panels because they pass the test in
 * docs/vertical-pager-skeleton.md: each has its own title, its own
 * description, and its own reason to be linked to. Someone sends a friend
 * "we should do the happy hour" — that link should unfurl as the happy hour,
 * not as the restaurant in general. Panels cannot do that; routes can.
 *
 * Copy is placeholder. The shape is not. */

import type { Page, Section } from "../types";
import { DOORS } from "./home";

const ADDRESS = ["000 Street Name", "San Francisco, CA"];

function tail(email = "hello@parasol.example"): Section[] {
  return [
    {
      kind: "facts",
      id: "visit",
      label: "Visit",
      eyebrow: "03 — Visit",
      heading: "Hours & location",
      columns: [
        { heading: "Address", lines: ADDRESS },
        { heading: "Getting here", lines: ["Two blocks from the park", "Street parking after 6"] },
      ],
    },
    {
      kind: "reserve",
      id: "reserve",
      label: "Reserve",
      eyebrow: "04 — Reserve",
      heading: "Book a table",
      cta: { label: "Reservations", href: `mailto:${email}` },
      email,
    },
  ];
}

function door(slug: string) {
  const found = DOORS.find((d) => d.slug === slug);
  if (!found) throw new Error(`No door named "${slug}"`);
  return found;
}

function service(
  slug: string,
  title: string,
  description: string,
  lede: string[],
  detail: { heading: string; body: string[] },
): Page {
  const d = door(slug);
  return {
    slug,
    path: `/${slug}`,
    title,
    description,
    sections: [
      {
        kind: "feature",
        id: slug,
        label: d.name,
        eyebrow: `01 — ${d.name}`,
        heading: d.name,
        body: [d.when, ...lede],
        image: d.image,
        /* the LCP candidate for this route — exactly one per route */
        priority: true,
      },
      {
        kind: "prose",
        id: "detail",
        label: "The detail",
        eyebrow: "02 — The detail",
        heading: detail.heading,
        body: detail.body,
      },
      ...tail(),
    ],
  };
}

export function brunch(): Page {
  return service(
    "brunch",
    "Brunch at Parasol — weekends, 10 to 2",
    "Eggs, a great deal of citrus, and the good bread while it lasts. Saturday and Sunday, 10am to 2pm, in San Francisco.",
    ["Eggs, a great deal of citrus, and the good bread while it lasts."],
    {
      heading: "Placeholder headline about brunch.",
      body: [
        "Two or three sentences about what the kitchen does before noon. Replace all of this later.",
        "Walk-ins take the counter; the room takes reservations.",
      ],
    },
  );
}

export function happyHour(): Page {
  return service(
    "happy-hour",
    "Happy Hour at Parasol — Tuesday to Friday, 4.30 to 6",
    "Half-price oysters and a short list of cold things, counter only. Tuesday through Friday, 4.30pm to 6pm, in San Francisco.",
    ["Half-price oysters and a short list of cold things, counter only."],
    {
      heading: "Placeholder headline about the counter.",
      body: [
        "Two or three sentences about the early hours and what is cheap while they last. Replace all of this later.",
        "Counter only, no reservations, first come.",
      ],
    },
  );
}

export function dinner(): Page {
  return service(
    "dinner",
    "Dinner at Parasol — Tuesday to Saturday, from 5.30",
    "Five courses, written that afternoon and cooked over the fire. Tuesday through Saturday from 5.30pm, in San Francisco.",
    ["Five courses, written that afternoon and cooked over the fire."],
    {
      heading: "Placeholder headline about dinner.",
      body: [
        "Two or three sentences about the fire, the market and the length of the menu. Replace all of this later.",
        "The menu changes daily and is written the same afternoon it is cooked.",
      ],
    },
  );
}
