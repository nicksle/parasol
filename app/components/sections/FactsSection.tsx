import type { Section } from "~/content/types";
import Heading from "../Heading";

type Facts = Extract<Section, { kind: "facts" }>;

export default function FactsSection({ section, isFirst }: { section: Facts; isFirst: boolean }) {
  return (
    <div className="wrap">
      {section.eyebrow ? <p className="reveal eyebrow">{section.eyebrow}</p> : null}
      <Heading id={section.id} isFirst={isFirst}>
        {section.heading}
      </Heading>
      <div className="reveal cols">
        {section.columns.map((column) => (
          <div key={column.heading}>
            <h3>{column.heading}</h3>
            <p className="body">
              {column.lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
