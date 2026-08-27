import { useState } from 'react'

/* Placeholder sections. Copy, palette and type are all stand-ins. */

/* The hero renders nothing. It is the intro animation's final frame: <Intro>
   stays mounted behind .site and the hero page is transparent, so what you see
   here is the wordmark the animation ended on.

   The section element still exists (App.jsx maps over SECTIONS), so it holds
   its 100svh scroll slot and its pager dot — it just has no content of its own.

   The previous placeholder copy — h1, lede, Enter button, scroll hint — is in
   legacy/2026-08-26b/sections.jsx. */
export function Hero({ onJumpTo }) {
  return (
    <div className="hero-frame">
      {/* Two rows of three. Every cell is explicit, including the empty ones,
          so the open slots read as slots rather than as cells nobody claimed. */}
      <span className="hero-slot hero-slot--tl" aria-hidden="true" />
      <span className="hero-slot hero-slot--tc" aria-hidden="true" />

      <button className="hero-slot hero-slot--tr reveal" type="button" onClick={() => onJumpTo('reserve')}>
        Reserve
      </button>

      {/* Hangs off --hero-word-baseline, which Intro publishes each frame.
          Absolutely positioned, so it is outside the corner grid. */}
      <p className="hero-tagline reveal">
        A California bistrobar with a touch of the Mediterranean
      </p>

      <address className="hero-slot hero-slot--bl reveal">
        000 Street Name<br />San Francisco, CA
      </address>

      <button className="hero-slot hero-slot--bc reveal" type="button" onClick={() => onJumpTo('menu')}>
        View our offerings
      </button>

      <div className="hero-slot hero-slot--br reveal">
        Tue–Sat · 5–10pm<br />Sun · 10am–2pm<br />Mon · closed
      </div>
    </div>
  )
}

/* The three services, presented plainly: three equal columns divided by
   hairlines, in the page's own cream.

   This started as the section lab's variant 06 ("Sun path"), which walked the
   sun along an arc and ran the palette from morning into evening. Both the sun
   stage and the light shift are out — what is left is the content and the
   equal weighting, which was the actual brief: a fork in the road where all
   three lead somewhere.

   Lab, if the light is ever wanted back: claude/section-lab-join-us-for.md.
   Copy is placeholder, same as everywhere else.

   PLACEHOLDER images, all free under the Unsplash License, hotlinked the same
   way the hero backdrop is — swap `img` for the real photography.
     brunch  Colin Michel                      unsplash.com/photos/rMXsuun3CuQ
     happy   David Todd McCarty                unsplash.com/photos/DQTlMrN-MiQ
     dinner  Ambitious Studio | Rick Barrett   unsplash.com/photos/4GNyMaoOV8c */
const SERVICES = [
  {
    key: 'brunch',
    name: 'Brunch',
    when: 'Sat & Sun · 10 – 2',
    line: 'Eggs, a great deal of citrus, and the good bread while it lasts.',
    go: 'See the brunch menu',
    img: 'https://images.unsplash.com/photo-1621523133136-cea844f32bdf?auto=format&fit=crop&w=1600&q=75',
  },
  {
    key: 'happy',
    name: 'Happy Hour',
    when: 'Tue – Fri · 4.30 – 6',
    line: 'Half-price oysters and a short list of cold things, counter only.',
    go: 'See what\u2019s pouring',
    img: 'https://images.unsplash.com/photo-1755633128332-269b5ccac6fd?auto=format&fit=crop&w=1600&q=75',
  },
  {
    key: 'dinner',
    name: 'Dinner',
    when: 'Tue – Sat · from 5.30',
    line: 'Five courses, written that afternoon and cooked over the fire.',
    go: 'See the menu',
    img: 'https://images.unsplash.com/photo-1706011465964-7a226eea129a?auto=format&fit=crop&w=1600&q=75',
  },
]

const Arrow = () => (
  <svg width="14" height="8" viewBox="0 0 14 8" fill="none" stroke="currentColor"
       strokeWidth="1.2" aria-hidden="true">
    <path d="M0 4h12M9 1l3 3-3 3" />
  </svg>
)

export function JoinUsFor({ index, onJumpTo }) {
  /* Which column the pointer is over. Resting state is the first service
     rather than "nothing", so the plate is never empty — and so a touch
     device, which never fires mouseenter, still gets a picture. */
  const [active, setActive] = useState(0)

  return (
    <div className="wrap">
      <p className="reveal eyebrow">0{index} — Join us for</p>

      {/* All three are in the DOM and stacked, cross-fading on opacity.
          Rendering only the active one would mean the browser starts the
          fetch on first hover, and you would watch it load. */}
      <div className="reveal svc-plate" aria-hidden="true">
        {SERVICES.map((s, i) => (
          <div
            key={s.key}
            className={`svc-shot${i === active ? ' svc-shot--on' : ''}`}
            style={{ backgroundImage: `url(${s.img})` }}
          />
        ))}
      </div>

      <div className="reveal svc-row" onMouseLeave={() => setActive(0)}>
        {SERVICES.map((s, i) => (
          <div className="svc" key={s.key} onMouseEnter={() => setActive(i)}>
            <p className="svc-when">{s.when}</p>
            <h3 className="svc-name">{s.name}</h3>
            <p className="svc-line">{s.line}</p>
            <button
              className="svc-go"
              type="button"
              onFocus={() => setActive(i)}
              onClick={() => onJumpTo('menu')}
            >
              {s.go}
              <Arrow />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function About({ index }) {
  return (
    <div className="wrap">
      <p className="reveal eyebrow">0{index} — About</p>
      <h2 className="reveal">Placeholder headline about the restaurant.</h2>
      <p className="reveal body">
        Two or three sentences of copy go here. Enough to set the tone without
        saying much. Replace all of this later.
      </p>
    </div>
  )
}

const DISHES = [
  ['Dish name', '00'],
  ['Dish name', '00'],
  ['Dish name', '00'],
  ['Dish name', '00'],
]

export function Menu({ index }) {
  return (
    <div className="wrap">
      <p className="reveal eyebrow">0{index} — Menu</p>
      <h2 className="reveal">Menu</h2>
      <ul className="reveal menu-list">
        {DISHES.map(([name, price], i) => (
          <li key={i}>
            <span>{name}</span><span className="dots" /><span>{price}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Visit({ index }) {
  return (
    <div className="wrap">
      <p className="reveal eyebrow">0{index} — Visit</p>
      <h2 className="reveal">Hours &amp; location</h2>
      <div className="reveal cols">
        <div>
          <h3>Hours</h3>
          <p className="body">Tue–Sat · 5–10pm<br />Sun · 10am–2pm<br />Mon · closed</p>
        </div>
        <div>
          <h3>Address</h3>
          <p className="body">000 Street Name<br />San Francisco, CA</p>
        </div>
      </div>
    </div>
  )
}

export function Reserve({ index }) {
  return (
    <div className="wrap center">
      <p className="reveal eyebrow">0{index} — Reserve</p>
      <h2 className="reveal">Book a table</h2>
      <a className="reveal btn" href="#reserve">Reservations</a>
      <footer className="reveal foot">
        <span>© {new Date().getFullYear()} Parasol</span>
        <span>hello@parasol.example</span>
      </footer>
    </div>
  )
}
