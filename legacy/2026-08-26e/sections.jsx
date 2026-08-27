/* Placeholder sections. Copy, palette and type are all stand-ins. */

/* The hero renders nothing. It is the intro animation's final frame: <Intro>
   stays mounted behind .site and the hero page is transparent, so what you see
   here is the wordmark the animation ended on.

   The section element still exists (App.jsx maps over SECTIONS), so it holds
   its 100svh scroll slot and its pager dot — it just has no content of its own.

   The previous placeholder copy — h1, lede, Enter button, scroll hint — is in
   legacy/2026-08-26b/sections.jsx. */
export function Hero() {
  return null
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
