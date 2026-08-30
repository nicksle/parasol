import type { Section } from "~/content/types";
import Heading from "../Heading";
import Picture from "../Picture";

type Feature = Extract<Section, { kind: "feature" }>;

export default function FeatureSection({
  section,
  isFirst,
}: {
  section: Feature;
  isFirst: boolean;
}) {
  return (
    <div className="wrap feature">
      <div className="feature-text">
        {section.eyebrow ? <p className="reveal eyebrow">{section.eyebrow}</p> : null}
        <Heading id={section.id} isFirst={isFirst} className="feature-name">
          {section.heading}
        </Heading>
        {section.body.map((paragraph) => (
          <p className="reveal body" key={paragraph}>
            {paragraph}
          </p>
        ))}
      </div>
      <figure className="reveal feature-shot">
        <Picture
          image={section.image}
          priority={section.priority ?? false}
          sizes="(max-width: 820px) 100vw, 46vw"
        />
        {section.image.credit ? (
          <figcaption className="credit">{section.image.credit}</figcaption>
        ) : null}
      </figure>
    </div>
  );
}
