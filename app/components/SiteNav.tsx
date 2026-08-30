import { Link } from "react-router";
import type { Section } from "~/content/types";

export default function SiteNav({
  sections,
  active,
  hidden = false,
}: {
  sections: Section[];
  active: string;
  hidden?: boolean;
}) {
  /* The first panel is the hero; it has the rail and the brand already. */
  const links = sections.slice(1);

  return (
    <header className={`nav${hidden ? " nav--hidden" : ""}`} inert={hidden || undefined}>
      <Link className="brand" to="/">
        Parasol
      </Link>
      <nav aria-label="Sections">
        <ul className="nav-links">
          {links.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className={section.id === active ? "current" : undefined}
                aria-current={section.id === active ? "true" : undefined}
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
