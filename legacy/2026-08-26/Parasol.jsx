import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'

/* ============================================================
   PARASOL — line drawing.

   Same projected-cone geometry as before, but drawn as ink: uniform
   stroke, no shading, no gradients. Each gore is filled with the paper
   colour so the panels in front occlude the ribs behind them — that's
   hidden-line removal for free, and it's why this still reads as a
   rotating object without any 3D shading.

   Everything below is stroke geometry. `setAngle` writes the `d`
   attributes directly; fill and stroke live in CSS, so a frame costs
   12 string writes and nothing else.
   ============================================================ */

const RIBS = 16
const R = 62                       // rim radius
const H = 46                       // apex height above the rim plane
const TILT = (21 * Math.PI) / 180  // how far above the parasol we sit
const SIN_A = Math.sin(TILT)
const COS_A = Math.cos(TILT)
const SAG = 3.5                    // how far the fabric dips between ribs
const BULGE = 1.0                  // ...and how far it pushes past the rib tips
const TAU = Math.PI * 2

const APEX_Y = -H * COS_A

const projY = (h, z) => -h * COS_A - z * SIN_A
const r2 = (n) => Math.round(n * 100) / 100

/* one gore: apex, down the rib, along the scalloped rim, back up */
function panelPath(a0, a1) {
  const am = (a0 + a1) / 2
  const x0 = R * Math.cos(a0)
  const y0 = projY(0, R * Math.sin(a0))
  const x1 = R * Math.cos(a1)
  const y1 = projY(0, R * Math.sin(a1))

  // point the fabric edge should actually pass through, mid-span
  const sx = BULGE * R * Math.cos(am)
  const sy = projY(-SAG, BULGE * R * Math.sin(am))

  // solve the quadratic control point so the curve hits (sx, sy) at t = .5
  const cx = 2 * sx - (x0 + x1) / 2
  const cy = 2 * sy - (y0 + y1) / 2

  return `M0,${r2(APEX_Y)}L${r2(x0)},${r2(y0)}Q${r2(cx)},${r2(cy)} ${r2(x1)},${r2(y1)}Z`
}

const Parasol = forwardRef(function Parasol(props, ref) {
  const paths = useRef([])

  const draw = (angle) => {
    const step = TAU / RIBS
    const panels = []

    for (let i = 0; i < RIBS; i++) {
      const a0 = angle + i * step
      panels.push({ d: panelPath(a0, a0 + step), depth: Math.sin(a0 + step / 2) })
    }

    // far first, near painted over it — the paper fill does the occluding
    panels.sort((a, b) => b.depth - a.depth)

    for (let i = 0; i < RIBS; i++) {
      paths.current[i]?.setAttribute('d', panels[i].d)
    }
  }

  useImperativeHandle(ref, () => ({ setAngle: draw }), [])
  useLayoutEffect(() => { draw(0) }, [])

  return (
    <svg
      className="parasol"
      viewBox="-108 -150 216 268"
      role="img"
      aria-label="A spinning parasol"
    >
      {/* shaft and knob — drawn first so the canopy covers the top of it */}
      <g className="parasol__shaft">
        <path d={`M0,${r2(APEX_Y)} L0,92`} />
        <circle cx="0" cy="97.5" r="5.5" />
      </g>
      <g className="parasol__canopy">
        {Array.from({ length: RIBS }, (_, i) => (
          <path key={i} ref={(el) => { paths.current[i] = el }} />
        ))}
      </g>
      <g className="parasol__finial">
        <path d={`M0,${r2(APEX_Y)} L0,${r2(APEX_Y - 15)}`} />
        <circle cx="0" cy={r2(APEX_Y - 18)} r="2.6" />
      </g>
    </svg>
  )
})

export default Parasol
