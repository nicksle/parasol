/* The home page — four panels, and the footer PageView puts under them.
 *
 * It was six: Home, Join us, About, Menu, Visit, Reserve. The three that are
 * gone are not deleted, they are unlisted — `drinks`, `facts` and `reserve`
 * are still section kinds with components and styles, and re-adding one is
 * an entry in this array. What is gone is the claim: hours, an address, a
 * reservation form and a drinks list that were all invented, sitting on a page
 * shown to the person who actually knows those answers.
 *
 * What is left is what the site can currently stand behind — the room, the
 * three services, and the menus, which come from Mise and are real data even
 * while the catalog behind them is a mock. Contact came back in December 2026,
 * with the real answers this time: see content/visit.ts.
 *
 * Copy is still placeholder except where marked. Palette, type and photography
 * are real decisions; the words are stand-ins. */

import type { Door, Page } from "../types";
import { photo } from "../media";
import { SERVICE_COPY } from "../menus";
import { MOSAIC } from "../mosaic";
import { ADDRESS, HOURS_SHORT, LINKS } from "../visit";

/* Name and hours come from SERVICE_COPY — the same table the menu sheet reads
   — so a doorway and the menu it opens cannot disagree about when the service
   runs. Only the sentence and the link label are the doorway's own.

   The photographs are art-directed to the services rather than picked at
   random, and each door has one of its own: morning light, then a poured
   glass, then an evening room. The panel reads as one day getting later as
   your eye crosses it. */
function door(slug: string, image: string, line: string, go: string, opens = slug): Door {
  const copy = SERVICE_COPY[slug];
  if (!copy) throw new Error(`No editorial copy for the "${slug}" service.`);
  return { slug, opens, name: copy.name, when: copy.when, line, go, image: photo(image) };
}

export const DOORS: Door[] = [
  door(
    "brunch",
    "daytime-conservatory",
    "Borek and croissants, eggs and toasts, then salads, sandwiches and a burger.",
    "See the daytime menu",
  ),
  door(
    "happy-hour",
    "happy-hour-counter",
    "Cocktails, wine and draft beer, in the hours between lunch and dinner.",
    "See what’s pouring",
    /* Parasol does not publish a happy hour list, so this shows the drinks.
       When Mise has one, drop this line and the door opens it. */
    "drinks",
  ),
  door(
    "dinner",
    "dinner-room",
    "Plates for the table, then short rib, steak frites, octopus and gnocchi.",
    "See the menu",
  ),
];

export function home(): Page {
  return {
    slug: "home",
    path: "/",
    title: "Parasol — a California bistrobar in San Francisco",
    description:
      "A California bistrobar with a touch of the Mediterranean, in the room on the corner of Market and Noe. Daytime, happy hour and dinner.",
    intro: true,
    /* The card is named rather than found. Neither of the two panels with
       photography has a single representative one — the doorways have three
       and the carousel has eight — so the choice is editorial: the glasshouse,
       because the building is the argument. */
    card: photo("room-glasshouse"),
    sections: [
      {
        kind: "hero",
        id: "hero",
        label: "Home",
        heading: "Parasol",
        /* Broken by meaning, not by whatever fits: \n is the line break. */
        tagline: "A California bistrobar\nwith a touch of the Mediterranean",
        address: ADDRESS,
        hours: HOURS_SHORT,
        links: [
          { label: "Reservations", to: LINKS.reserve },
          { label: "View offerings", to: "#join-us" },
        ],
      },
      {
        kind: "doorways",
        id: "join-us",
        label: "Join us",
        eyebrow: "01 — Join us for",
        /* Screen-reader only: the three door names ARE the heading visually,
           and a fourth line above them would be a label for a thing that is
           already labelled. */
        heading: "Join us for",
        doors: DOORS,
      },
      {
        kind: "mosaic",
        id: "about",
        label: "The room",
        heading: { lead: "a Castro institution,", turn: "revitalized" },
        open: "See the room",
        tiles: MOSAIC,
      },
      {
        kind: "contact",
        id: "contact",
        label: "Contact",
        heading: "Pull up a chair.",
        body: "Coffee, dinner, cocktails, and good company.",
      },
    ],
  };
}
