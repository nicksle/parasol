import { useState } from "react";
import type { Section } from "~/content/types";
import Heading from "../Heading";
import Picture from "../Picture";
import { useOpenMenu } from "../menu/MenuContext";

type Doorways = Extract<Section, { kind: "doorways" }>;

const Arrow = () => (
  <svg width="14" height="8" viewBox="0 0 14 8" fill="none" stroke="currentColor"
       strokeWidth="1.2" aria-hidden="true">
    <path d="M0 4h12M9 1l3 3-3 3" />
  </svg>
);

/* Three equal columns divided by hairlines: a fork in the road where all three
 * lead somewhere, so all three carry equal weight and none of them is styled
 * as the recommendation.
 *
 * Each one opens the menu sheet rather than navigating. The menus come from
 * Mise at runtime (content/feed.ts), so they are not routes any more — there
 * is no build output for /dinner to be, and a page that had to be rebuilt to
 * change a price is the thing this replaced. */
export default function DoorwaysSection({
  section,
  isFirst,
}: {
  section: Doorways;
  isFirst: boolean;
}) {
  const openMenu = useOpenMenu();

  /* Which column the pointer is over. The resting state is the first door
     rather than "nothing", so the plate is never empty — and a touch device,
     which never fires mouseenter, still gets a picture. */
  const [active, setActive] = useState(0);

  return (
    <div className="wrap">
      {section.eyebrow ? <p className="reveal eyebrow">{section.eyebrow}</p> : null}
      <Heading id={section.id} isFirst={isFirst} className="sr-only">
        {section.heading}
      </Heading>

      {/* All three are in the DOM and stacked, cross-fading on opacity.
          Rendering only the active one would start the fetch on first hover,
          and you would watch it load. */}
      <div className="reveal plate" aria-hidden="true">
        {section.doors.map((door, i) => (
          <div key={door.slug} className={`plate-shot${i === active ? " is-on" : ""}`}>
            <Picture
              image={door.image}
              alt=""
              /* The plate is the width of .wrap and never wider than 980px. */
              sizes="(max-width: 1028px) 100vw, 980px"
              /* The first plate is on screen the moment the panel is, and it
                 is the only image above the fold on this route. */
              priority={i === 0}
            />
          </div>
        ))}
      </div>

      <ul className="reveal door-row" onMouseLeave={() => setActive(0)}>
        {section.doors.map((door, i) => (
          <li className="door" key={door.slug} onMouseEnter={() => setActive(i)}>
            <p className="door-when">{door.when}</p>
            <h3 className="door-name">{door.name}</h3>
            <p className="door-line">{door.line}</p>
            {/* The button carries the accessible name, not the heading: a
                heading is not an interactive element, and the whole cell is
                the target via ::after so the label does not become a small
                word in the middle of a large clickable-looking block. */}
            <button
              className="door-go"
              type="button"
              onFocus={() => setActive(i)}
              onClick={() => openMenu(door.opens)}
            >
              {door.go}
              <Arrow />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
