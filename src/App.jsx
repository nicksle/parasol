import { useCallback, useEffect, useState } from 'react'
import Intro from './components/Intro.jsx'
import Nav from './components/Nav.jsx'
import Pager from './components/Pager.jsx'
import { Hero, JoinUsFor, About, Visit, Reserve } from './components/sections.jsx'
import Menu from './components/DrinkMenu.jsx'
import { usePagedScroll, useReveal } from './hooks/usePagedScroll.js'

export const SECTIONS = [
  { id: 'hero', label: 'Home', Component: Hero },
  { id: 'services', label: 'Join us', Component: JoinUsFor },
  { id: 'about', label: 'About', Component: About },
  { id: 'menu', label: 'Menu', Component: Menu },
  { id: 'visit', label: 'Visit', Component: Visit },
  { id: 'reserve', label: 'Reserve', Component: Reserve },
]

export default function App() {
  const [introDone, setIntroDone] = useState(false)
  const { current, goTo, setPage } = usePagedScroll(SECTIONS.length, introDone)
  useReveal(introDone)

  const finish = useCallback(() => setIntroDone(true), [])

  /* Jump by section id rather than index. Indices shift the moment a section
     is inserted — 'services' just pushed About, Menu, Visit and Reserve down
     one — and a stale number fails silently by landing on the wrong page. */
  const goToId = useCallback(
    (id) => goTo(SECTIONS.findIndex((s) => s.id === id)),
    [goTo]
  )

  // lock the page while the intro plays
  useEffect(() => {
    document.documentElement.classList.toggle('intro-locked', !introDone)
    if (introDone) window.scrollTo(0, 0)
  }, [introDone])

  return (
    <>
      {/* HANDOFF — see docs/intro-dropin.md.
          Act two ends with the wordmark filling the screen, so Intro must NOT
          unmount at onDone or the type vanishes mid-frame. It stays mounted,
          drops behind (.intro--behind), and .site fades in over it.
          If the hero should instead own a selectable <h1> that matches the
          intro's final frame, that's option (a) in the drop-in notes. */}
      <Intro onDone={finish} className={introDone ? 'intro--behind' : ''} />

      <div className={`site${introDone ? ' site--in' : ''}`}>
        <Nav sections={SECTIONS} current={current} onJump={goTo} hidden={current === 0} />
        <Pager sections={SECTIONS} current={current} onJump={goTo} />

        <main className="pages">
          {SECTIONS.map(({ id, label, Component }, i) => (
            <section
              key={id}
              id={id}
              className={`page${id === 'hero' ? ' page--hero' : ''}`}
              data-label={label}
              ref={(el) => setPage(el, i)}
            >
              <Component index={i} onJump={goTo} onJumpTo={goToId} />
            </section>
          ))}
        </main>
      </div>
    </>
  )
}
