import { useState } from "react";
import { Link } from "react-router";
import type { Section } from "~/content/types";
import Heading from "../Heading";
import Picture from "../Picture";

type Doorways = Extract<Section, { kind: "doorways" }>;

const Arrow = () => (
  <svg width="14" height="8" viewBox="0 0 14 8" fill="none" stroke="currentColor"
       strokeWidth="1.2" aria-hidden="true">
    <path d="M0 4h12M9 1l3 3-3 3" />
  </svg>
);

/* Three equal columns divided by hairlines: a fork in the road where all three
 * lead somewhere. Each one is a route, not a panel — see content/pages/services.ts. */
export default function DoorwaysSection({
  section,
  isFirst,
}: {
  section: Doorways;
  isFirst: boolean;
}) {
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
            <Picture image={door.image} priority={i === 0} />
          </div>
        ))}
      </div>

      <ul className="reveal door-row" onMouseLeave={() => setActive(0)}>
        {section.doors.map((door, i) => (
          <li className="door" key={door.slug} onMouseEnter={() => setActive(i)}>
            <p className="door-when">{door.when}</p>
            <h3 className="door-name">
              <Link to={`/${door.slug}`} onFocus={() => setActive(i)}>
                {door.name}
              </Link>
            </h3>
            <p className="door-line">{door.line}</p>
            <span className="door-go" aria-hidden="true">
              {door.go}
              <Arrow />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
