import type { Drink, Section } from "~/content/types";
import Heading from "../Heading";

type Drinks = Extract<Section, { kind: "drinks" }>;

const bare = (n: number | undefined) => (n == null ? "—" : n.toFixed(0));
const money = (n: number | undefined) => (n == null ? "—" : `$${n.toFixed(0)}`);

function Row({ drink }: { drink: Drink }) {
  const isPour = drink.kind === "pour";
  const out = !drink.available;

  /* Glass and bottle carry independent sold-out flags. When the open bottle
     blows, the pour is gone but the cellar bottle is not — the row stays,
     tagged, with the glass price dashed. */
  const glassGone = isPour && drink.glass != null && !drink.glassAvailable;
  const bottleGone = isPour && drink.bottle != null && !drink.bottleAvailable;

  return (
    <li className={out ? "is-out" : undefined}>
      <div className="drink-line">
        <span className="drink-name">
          {drink.name}
          {drink.lastOne && <span className="drink-tag">last bottle</span>}
          {glassGone && !out && <span className="drink-tag">bottle only</span>}
          {out && <span className="drink-tag">86</span>}
        </span>

        {isPour && <span className="drink-vintage">{drink.vintage}</span>}

        <span className="dots" aria-hidden="true" />

        {isPour ? (
          <>
            <span className={`drink-price${drink.glass == null || glassGone ? " is-dim" : ""}`}>
              {glassGone ? "—" : bare(drink.glass)}
            </span>
            <span className={`drink-price${bottleGone ? " is-dim" : ""}`}>
              {bottleGone ? "—" : bare(drink.bottle)}
            </span>
          </>
        ) : (
          <span className="drink-price drink-price--single">{money(drink.price)}</span>
        )}
      </div>

      {drink.sub ? <p className="drink-sub">{drink.sub}</p> : null}
    </li>
  );
}

/* Forty-one drinks in two columns, the way a printed drink menu has always
 * solved the same problem.
 *
 * The old build kept this inside one viewport by scrolling the list within the
 * panel — a nested scroll container inside a snap container, which is fragile
 * on touch and invisible to anyone who does not notice the list moves. The
 * panel is marked `tall` in the content instead: it opts out of snapping and
 * simply runs long, and the rail still tracks it. */
export default function DrinksSection({ section, isFirst }: { section: Drinks; isFirst: boolean }) {
  const firstPour = section.menu.findIndex((s) => s.items.some((i) => i.kind === "pour"));

  return (
    <div className="wrap">
      {section.eyebrow ? <p className="reveal eyebrow">{section.eyebrow}</p> : null}
      <Heading id={section.id} isFirst={isFirst}>
        {section.heading}
      </Heading>

      <div className="reveal drinks">
        {section.menu.map((group, i) => (
          <section className="drink-section" key={group.name}>
            <h3>{group.name}</h3>

            {i === firstPour && (
              <div className="drink-cols" aria-hidden="true">
                <span>Glass</span>
                <span>Bottle</span>
              </div>
            )}

            <ul className="menu-list">
              {group.items.map((drink) => (
                <Row drink={drink} key={drink.id} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
