import type { Section } from "~/content/types";
import { ADDRESS, EMAIL, HOURS, LINKS } from "~/content/visit";
import Heading from "../Heading";
import Out from "../Out";

type Contact = Extract<Section, { kind: "contact" }>;

/* An invitation on the left, the answers on the right. The rows are the menus'
 * own layout, a name in the margin and hairlines beside it, because this is the
 * same job: find the line you came for. */
export default function ContactSection({ section, isFirst }: { section: Contact; isFirst: boolean }) {
  return (
    <div className="wrap contact">
      <div className="contact-ask">
        <div className="reveal">
          <Heading id={section.id} isFirst={isFirst} className="contact-line">
            {section.heading}
          </Heading>
        </div>
        <p className="reveal contact-body">{section.body}</p>
        <Out className="reveal btn contact-btn" href={LINKS.reserve}>Reserve a table</Out>
      </div>

      <dl className="contact-rows">
        <div className="reveal">
          <dt>Find us</dt>
          <dd>
            {ADDRESS.map((line) => <span key={line}>{line}</span>)}
            <Out href={LINKS.directions}>Get directions</Out>
          </dd>
        </div>
        <div className="reveal">
          <dt>Hours</dt>
          <dd>
            {HOURS.map(([days, time]) => (
              <span className="contact-day" key={days}>
                <span>{days}</span>
                <span>{time}</span>
              </span>
            ))}
          </dd>
        </div>
        <div className="reveal">
          <dt>Say hello</dt>
          <dd>
            <Out href={`mailto:${EMAIL}`}>{EMAIL}</Out>
            <Out href={LINKS.instagram}>@parasolsf</Out>
          </dd>
        </div>
        <div className="reveal">
          <dt>Parties</dt>
          <dd>
            From $50 a person, plus tax, service charges and fees.
            <Out href={LINKS.parties}>Plan your party</Out>
          </dd>
        </div>
      </dl>
    </div>
  );
}
