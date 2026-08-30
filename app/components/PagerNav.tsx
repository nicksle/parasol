import type { Section } from "~/content/types";

/* The panel rail.
 *
 * These are real anchors, which is the whole trick: the browser scrolls to the
 * target and moves focus into it for free, so a keyboard visitor lands where a
 * mouse visitor is looking. That is why every panel carries tabIndex={-1} —
 * without it the anchor scrolls but focus stays behind on the rail, and the
 * next Tab press walks the wrong panel. No click handler needed, and none
 * wanted: an anchor still works on middle-click, on right-click-copy, and
 * before the JavaScript has loaded. */
export default function PagerNav({
  sections,
  active,
}: {
  sections: Section[];
  active: string;
}) {
  return (
    <nav className="rail" aria-label="Panels">
      <ul>
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className={section.id === active ? "is-current" : undefined}
              aria-current={section.id === active ? "true" : undefined}
            >
              <span className="rail-dot" aria-hidden="true" />
              <span className="sr-only">{section.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
