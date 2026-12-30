import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Section } from "~/content/types";
import { onHeroExit } from "~/lib/heroMotion.js";
import Heading from "../Heading";
import Out from "../Out";

type Hero = Extract<Section, { kind: "hero" }>;

/* One moving piece of the hero. Two boxes, because it has two motions that can
 * overlap: the outer one leaves with the scroll, the inner one arrives once,
 * after the intro. `at` is its place in the queue, both ways. Directions are in
 * sections.css, by which corner it lives in. */
function Move({ at, className = "", children }: { at: number; className?: string; children: ReactNode }) {
  return (
    <span className={`mv ${className}`} style={{ "--at": at } as CSSProperties}>
      <span className="mv-in">{children}</span>
    </span>
  );
}

/* The hero is furniture around an empty middle: the intro animation's final
 * frame is what sits in the centre.
 *
 * The wordmark below is real text in the prerendered HTML, not a picture and
 * not a client-only flourish — a crawler, a link unfurler and a visitor with
 * JavaScript blocked all see it. When the intro is going to run, the boot
 * script in root.tsx has already put `intro-armed` on <html>, and CSS hides
 * this copy so the animated one is the only one on screen. */
export default function HeroSection({ section, isFirst }: { section: Hero; isFirst: boolean }) {
  const frame = useRef<HTMLDivElement>(null);
  const lines = section.tagline.split("\n").map((line) => line.split(" "));

  useEffect(
    () => onHeroExit((p: number) => frame.current?.style.setProperty("--out", p.toFixed(4))),
    [],
  );

  return (
    <div className="hero-frame" ref={frame}>
      <Heading id={section.id} isFirst={isFirst} className="hero-word">
        {section.heading}
      </Heading>

      <p className="hero-tagline">
        {lines.map((words, l) => (
          <span className="hero-line" key={l}>
            {words.flatMap((word, i) => [
              i ? " " : "",
              <Move key={i} at={i + lines.slice(0, l).flat().length} className="mv--word">
                {word}
              </Move>,
            ])}{" "}
          </span>
        ))}
      </p>

      {section.links[0] ? (
        <Out className="hero-slot hero-slot--tr" href={section.links[0].to}>
          <Move at={0}>{section.links[0].label}</Move>
        </Out>
      ) : null}

      <address className="hero-slot hero-slot--bl">
        {section.address.map((line, i) => (
          <Move key={line} at={i}>
            {line}
          </Move>
        ))}
      </address>

      {section.links[1] ? (
        <Out className="hero-slot hero-slot--bc" href={section.links[1].to}>
          <Move at={0}>{section.links[1].label}</Move>
        </Out>
      ) : null}

      <div className="hero-slot hero-slot--br">
        {section.hours.map((line, i) => (
          <Move key={line} at={i}>
            {line}
          </Move>
        ))}
      </div>
    </div>
  );
}
