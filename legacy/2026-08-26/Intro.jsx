import { useEffect, useRef } from 'react'
import Parasol from './Parasol.jsx'

/* ============================================================
   INTRO — the parasol rises, spins down to rest, wordmark fades in,
   then the whole thing dissolves into the site.

   One rAF loop drives everything and writes to refs directly; React
   renders this component exactly once.
   ============================================================ */

const SPIN_START = 4.0     // revolutions per second at t=0
const SPIN_IDLE = 0.07     // what it settles to
const SPIN_DECAY = 0.7     // seconds — how fast the spin bleeds off
const RISE = 2.3           // seconds — travel up to final position
const LIFT_FROM = 104      // px below where it ends up
const SCALE_FROM = 0.52
const MARK_AT = 1.0        // wordmark starts fading in
const MARK_DUR = 1.0
const HOLD = 0.6           // beat after everything lands
const OUT = 750            // ms — dissolve

const clamp01 = (n) => (n < 0 ? 0 : n > 1 ? 1 : n)
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeOut = (t) => 1 - Math.pow(1 - t, 2)

export default function Intro({ onDone }) {
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const shadowRef = useRef(null)
  const markRef = useRef(null)
  const parasolRef = useRef(null)
  const leaving = useRef(false)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let raf = 0
    let timer = 0
    let last = performance.now()
    const start = last
    let angle = 0

    function leave() {
      if (leaving.current) return
      leaving.current = true
      rootRef.current?.classList.add('intro--leaving')
      timer = window.setTimeout(onDone, OUT)
    }

    if (reduced) {
      // no motion: hold the finished frame briefly, then dissolve
      stageRef.current.style.transform = 'translate3d(0,0,0) scale(1)'
      markRef.current.style.opacity = '1'
      markRef.current.style.letterSpacing = '.14em'
      timer = window.setTimeout(leave, 900)
      return () => { clearTimeout(timer) }
    }

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000) // clamp: tab-switch safety
      last = now
      const t = (now - start) / 1000

      // spin: fast, decaying exponentially to a slow idle
      const rps = SPIN_IDLE + (SPIN_START - SPIN_IDLE) * Math.exp(-t / SPIN_DECAY)
      angle += dt * rps * Math.PI * 2
      parasolRef.current?.setAngle(angle)

      // rise and settle
      const e = easeOutCubic(clamp01(t / RISE))
      const lift = LIFT_FROM * (1 - e)
      const scale = SCALE_FROM + (1 - SCALE_FROM) * e
      stageRef.current.style.transform = `translate3d(0,${lift.toFixed(2)}px,0) scale(${scale.toFixed(3)})`

      // ground shadow tightens as it comes to rest
      const s = shadowRef.current
      s.style.opacity = (0.02 + 0.07 * e).toFixed(3)
      s.style.transform = `translate(-50%,0) scaleX(${(0.55 + 0.45 * e).toFixed(3)})`

      // wordmark
      const m = easeOut(clamp01((t - MARK_AT) / MARK_DUR))
      const mark = markRef.current
      mark.style.opacity = m.toFixed(3)
      mark.style.letterSpacing = `${(0.5 - 0.36 * m).toFixed(3)}em`
      mark.style.transform = `translateY(${((1 - m) * 12).toFixed(2)}px)`

      if (t > RISE + HOLD) { leave(); return }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    const skip = () => leave()
    window.addEventListener('pointerdown', skip)
    window.addEventListener('keydown', skip)
    window.addEventListener('wheel', skip, { passive: true })

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', skip)
    }
  }, [onDone])

  return (
    <div className="intro" ref={rootRef}>
      <div className="intro__center">
        <div className="intro__stage" ref={stageRef}>
          <Parasol ref={parasolRef} />
        </div>
        <div className="intro__shadow" ref={shadowRef} />
        <h1 className="intro__mark" ref={markRef}>Parasol</h1>
      </div>
      <button className="intro__skip" type="button">Skip</button>
    </div>
  )
}
