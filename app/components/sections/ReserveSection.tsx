import type { Section } from "~/content/types";
import Heading from "../Heading";

type Reserve = Extract<Section, { kind: "reserve" }>;

export default function ReserveSection({
  section,
  isFirst,
}: {
  section: Reserve;
  isFirst: boolean;
}) {
  return (
    <div className="wrap center">
      {section.eyebrow ? <p className="reveal eyebrow">{section.eyebrow}</p> : null}
      <Heading id={section.id} isFirst={isFirst}>
        {section.heading}
      </Heading>
      <a className="reveal btn" href={section.cta.href}>
        {section.cta.label}
      </a>
      <footer className="reveal foot">
        <span>© {new Date().getFullYear()} Parasol</span>
        <a href={`mailto:${section.email}`}>{section.email}</a>
      </footer>
    </div>
  );
}
