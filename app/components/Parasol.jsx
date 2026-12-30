import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { buildParasol, swingFor } from '../lib/parasolGeometry.js';
import { PALETTES } from '../lib/light.js';
import { SHAPE, RISE } from '../lib/introConfig.js';

/**
 * A line-drawing parasol: a real cone projected to 2D.
 *
 * React renders this once. Every frame after that goes straight to refs via
 * setFrame(), so the animation never touches the reconciler.
 *
 *   setFrame({ tilt, spin, rate, y, scale, opacity })
 *
 * Two things here are load-bearing and easy to break:
 *
 * 1. Each gore is FILLED, and the near ones are drawn last. That painter's
 *    sort is the hidden-line removal — it is why the spin reads at all.
 * 2. Opacity goes on the outer <g>, never on the paths. Fade the paths and
 *    the fills go translucent, the hidden ribs show through, and the drawing
 *    falls apart exactly as it exits.
 */
const Parasol = forwardRef(function Parasol({ maxItems = 40, palette = PALETTES.night }, ref) {
  const groupRef = useRef(null);
  const shaftRef = useRef(null);
  const knobStemRef = useRef(null);
  const knobRef = useRef(null);
  const pathRefs = useRef([]);

  // a fixed pool, so no node is ever created or destroyed mid-animation
  const slots = useMemo(
    () => Array.from({ length: maxItems }, (_, i) => i),
    [maxItems]
  );

  useImperativeHandle(ref, () => ({
    setFrame({ tilt, spin, rate, y = 0, scale = 1, opacity = 1 }) {
      const g = buildParasol(tilt, spin, swingFor(rate, RISE.spin0), palette);

      groupRef.current.setAttribute(
        'transform',
        `translate(0,${y.toFixed(2)}) scale(${scale.toFixed(4)})`
      );
      groupRef.current.setAttribute('opacity', opacity.toFixed(3));

      shaftRef.current.setAttribute('y1', g.apexY);
      shaftRef.current.setAttribute('y2', g.shaftEnd);
      knobStemRef.current.setAttribute('y1', g.knobY);
      knobStemRef.current.setAttribute('y2', g.apexY);
      knobRef.current.setAttribute('cy', g.knobCY);

      for (let i = 0; i < slots.length; i++) {
        const el = pathRefs.current[i];
        if (!el) continue;
        const item = g.items[i];
        if (!item) {
          el.setAttribute('d', '');
          continue;
        }
        el.setAttribute('d', item.d);
        el.setAttribute('fill', item.fill || 'none');
        el.setAttribute('stroke-width', item.w);
      }
    },
  }));

  return (
    <g ref={groupRef} className="parasol">
      <line
        ref={shaftRef}
        x1="0"
        x2="0"
        fill="none"
        stroke={palette.line}
        strokeWidth={SHAPE.lineW}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <line
        ref={knobStemRef}
        x1="0"
        x2="0"
        fill="none"
        stroke={palette.line}
        strokeWidth={SHAPE.lineW}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        ref={knobRef}
        cx="0"
        r={SHAPE.knob}
        fill="none"
        stroke={palette.line}
        strokeWidth={SHAPE.lineW}
        vectorEffect="non-scaling-stroke"
      />
      {slots.map((i) => (
        <path
          key={i}
          ref={(el) => {
            pathRefs.current[i] = el;
          }}
          stroke={palette.line}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  );
});

export default Parasol;
