import type { Section } from "~/content/types";
import Heading from "../Heading";

type Prose = Extract<Section, { kind: "prose" }>;

export default function ProseSection({ section, isFirst }: { section: Prose; isFirst: boolean }) {
  return (
    <div className="wrap">
      {section.eyebrow ? <p className="reveal eyebrow">{section.eyebrow}</p> : null}
      <Heading id={section.id} isFirst={isFirst}>
        {section.heading}
      </Heading>
      {section.body.map((paragraph) => (
        <p className="reveal body" key={paragraph}>
          {paragraph}
        </p>
      ))}
    </div>
  );
}
