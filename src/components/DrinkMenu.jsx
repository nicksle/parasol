/**
 * DrinkMenu.jsx — the drinks section, rendered from Mise.
 *
 * The data comes from src/data/menu.json, which Mise generates from the Square
 * POS catalog (`npm run export:site` over in the mise repo). Nothing here is
 * hand-maintained: prices and availability are the restaurant's, the menu
 * language is written once in Mise Studio.
 *
 * Follows the site's own conventions rather than importing its own stylesheet:
 * .wrap / .reveal / .eyebrow / .dots come from styles.css, and the drink-
 * specific rules were appended there under "drinks menu".
 *
 * Items without menu copy never render. Mise flags those `needsReview` — they
 * exist in the POS and in the staff-facing service reference, but a guest must
 * never see a terminal button label like TROUSSEAU on a public page.
 */

import { useMemo } from 'react'
import menu from '../data/menu.json'

const bare = n => (n == null ? '—' : Number(n).toFixed(0))
const money = n => (n == null ? '—' : `$${Number(n).toFixed(0)}`)

/* Wine reads as producer + cuvée; everything else uses its menu name. */
const nameOf = item =>
  item.producer
    ? item.cuvee ? `${item.producer} ‘${item.cuvee}’` : item.producer
    : item.menuName

const subOf = item =>
  item.kind === 'pour'
    ? [item.grape, item.region].filter(Boolean).join(' · ')
    : item.description

function Pour({ item }) {
  const isPour = item.kind === 'pour'
  const out = !item.available

  /* Glass and bottle carry independent sold_out flags. When the open bottle
     blows, the pour is gone but the cellar bottle is not — the row stays,
     tagged, with the glass price dashed. */
  const glassGone = isPour && item.glass != null && item.glassAvailable === false
  const bottleGone = isPour && item.bottle != null && item.bottleAvailable === false
  const lastOne = item.stock === 1 && item.available
  const sub = subOf(item)

  return (
    <li className={out ? 'is-out' : undefined}>
      <div className="drink-line">
        <span className="drink-name">
          {nameOf(item)}
          {lastOne && <span className="drink-tag">last bottle</span>}
          {glassGone && !out && <span className="drink-tag">bottle only</span>}
          {out && <span className="drink-tag">86</span>}
        </span>

        {isPour && <span className="drink-vintage">{item.vintage || 'NV'}</span>}

        <span className="dots" />

        {isPour ? (
          <>
            <span className={`drink-price${item.glass == null || glassGone ? ' is-dim' : ''}`}>
              {glassGone ? '—' : bare(item.glass)}
            </span>
            <span className={`drink-price${bottleGone ? ' is-dim' : ''}`}>
              {bottleGone ? '—' : bare(item.bottle)}
            </span>
          </>
        ) : (
          <span className="drink-price drink-price--single">{money(item.price)}</span>
        )}
      </div>

      {sub && <p className="drink-sub">{sub}</p>}
    </li>
  )
}

export default function DrinkMenu({ index }) {
  const sections = useMemo(
    () =>
      (menu?.sections ?? [])
        .map(s => ({ ...s, items: s.items.filter(i => !i.needsReview) }))
        .filter(s => s.items.length > 0),
    []
  )

  const firstPour = sections.findIndex(s => s.items.some(i => i.kind === 'pour'))

  return (
    <div className="wrap">
      <p className="reveal eyebrow">0{index} — Menu</p>
      <h2 className="reveal">Drinks</h2>

      <div className="reveal drinks">
        {sections.map((section, si) => (
          <section className="drink-section" key={section.name}>
            <h3>{section.name}</h3>

            {si === firstPour && (
              <div className="drink-cols" aria-hidden="true">
                <span>Glass</span>
                <span>Bottle</span>
              </div>
            )}

            <ul className="menu-list">
              {section.items.map(item => (
                <Pour item={item} key={item.id} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
