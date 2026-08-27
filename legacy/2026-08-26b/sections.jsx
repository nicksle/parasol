/* Placeholder sections. Copy, palette and type are all stand-ins. */

export function Hero({ onJump }) {
  return (
    <>
      <div className="wrap center">
        <h1 className="reveal display">Parasol</h1>
        <p className="reveal lede">A one-line placeholder for the thing Parasol actually is.</p>
        <button className="reveal btn" type="button" onClick={() => onJump(1)}>Enter</button>
      </div>
      <div className="scroll-hint" aria-hidden="true">Scroll</div>
    </>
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
