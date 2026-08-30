import type { Section } from "~/content/types";
import Heading from "../Heading";

type Hero = Extract<Section, { kind: "hero" }>;

/* The hero is furniture around an empty middle: the intro animation's final
 * frame is what sits in the centre.
 *
 * The wordmark below is real text in the prerendered HTML, not a picture and
 * not a client-only flourish — a crawler, a link unfurler and a visitor with
 * JavaScript blocked all see it. When the intro is going to run, the boot
 * script in root.tsx has already put `intro-armed` on <html>, and CSS hides
 * this copy so the animated one is the only one on screen. */
export default function HeroSection({ section, isFirst }: { section: Hero; isFirst: boolean }) {
  return (
    <div className="hero-frame">
      <Heading id={section.id} isFirst={isFirst} className="hero-word">
        {section.heading}
      </Heading>

      <p className="hero-tagline reveal">{section.tagline}</p>

      {section.links[0] ? (
        <a className="hero-slot hero-slot--tr reveal" href={section.links[0].to}>
          {section.links[0].label}
        </a>
      ) : null}

      <address className="hero-slot hero-slot--bl reveal">
        {section.address.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </address>

      {section.links[1] ? (
        <a className="hero-slot hero-slot--bc reveal" href={section.links[1].to}>
          {section.links[1].label}
        </a>
      ) : null}

      <div className="hero-slot hero-slot--br reveal">
        {section.hours.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </div>
    </div>
  );
}
