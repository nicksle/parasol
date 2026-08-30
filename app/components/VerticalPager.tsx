import type { Section } from "~/content/types";
import SectionRenderer from "./SectionRenderer";

/* The panels themselves. The snapping is in CSS (see styles/pager.css); this
 * component's only job is to put one section in each slot and wire the
 * accessibility attributes that make the rail work. */
export default function VerticalPager({ sections }: { sections: Section[] }) {
  return (
    <main className="pages" id="content">
      {sections.map((section, index) => (
        <section
          key={section.id}
          id={section.id}
          /* focusable-by-script only, so an anchor from the rail lands focus
             inside the panel instead of leaving it on the rail */
          tabIndex={-1}
          className={[
            "page",
            `page--${section.kind}`,
            /* A panel taller than the viewport keeps its snap position but
               drops scroll-snap-stop: always, which would otherwise force a
               stop at a panel you cannot flick past. See styles/pager.css. */
            section.tall ? "page--tall" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-labelledby={`${section.id}-heading`}
        >
          <SectionRenderer section={section} isFirst={index === 0} />
        </section>
      ))}
    </main>
  );
}
