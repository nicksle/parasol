# Parasol intro — drop-in

Six files. Copy into `~/Desktop/Projects/parasol/src/`, keeping the paths.

    src/lib/introConfig.js        every tuned constant, in one place
    src/lib/parasolGeometry.js    the cone, the fringe, the shading (no React)
    src/lib/introTimeline.js      rise / wordmark / act two as functions of t
    src/components/Parasol.jsx    renders the geometry, driven by setFrame()
    src/components/Intro.jsx      one rAF loop, the wordmark, onDone
    src/styles-intro.css          palette tokens + intro styles

`Parasol.jsx` and `Intro.jsx` replace the existing files of those names. The
old `Parasol.jsx` exposed `setAngle(radians)`; the new one takes a whole frame,
because tilt, scale, position and opacity all change during the intro now.

## Wiring

Merge `styles-intro.css` into `src/styles.css` — the `:root` block replaces the
cream/ink tokens, the rest appends.

In `App.jsx`, the intro no longer unmounts when it finishes (see Handoff):

```jsx
import { useState, useEffect } from 'react';
import Intro from './components/Intro.jsx';

export default function App() {
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('intro-locked', !introDone);
  }, [introDone]);

  return (
    <>
      {!introDone && <Intro onDone={() => setIntroDone(true)} />}
      {/* nav, pages, pager … */}
    </>
  );
}
```

## The beats

| t | what |
|---|---|
| 0.0 – 1.8 | parasol rises from 29 below at 0.52×, tilt easing 46° → −1° |
| 0.0 – ~1 | opening spin 2.1 rev/s decaying with τ 0.3 to the 0.07 idle |
| 1.5 – 2.4 | wordmark fades in, drifting down 14 units into place |
| 2.5 – 3.6 | wordmark grows to 24 from each viewport edge; parasol fades out |
| 4.0 | `onDone` |

Any pointerdown, keydown or wheel jumps to the end state.
`prefers-reduced-motion` shows the final frame for 900ms.

## Two things that are load-bearing

**The gore fills are the hidden-line removal.** Each gore is filled and the
near ones are drawn last — that painter's sort is why the spin reads with no
shading. The fills must stay opaque and must match `--field`.

**Opacity goes on the group, never the paths.** `Parasol.jsx` sets it on the
wrapping `<g>`. Move it onto the paths and the fills turn translucent, the
hidden far ribs show through, and the drawing disintegrates exactly as it
exits.

## Units

The SVG viewBox is `layout.viewportW` wide (620 desktop, 330 mobile), so
everything scales with the viewport and the composition is identical at any
size. The height comes from the *real* window aspect, not the layout's
reference aspect, so there is no letterboxing or cropping and the act-two
margins land where they were tuned.

One consequence: `act2Margin: 24` is 24 *viewBox units*, which is 24/620 of the
viewport — about 56px on a 1440px screen, not 24px. If you want a literal 24
CSS pixels, scale it per render:

```js
margin = 24 * (layout.viewportW / window.innerWidth)
```

## Handoff — decide this before shipping

Act two ends with the wordmark filling the screen. If `Intro` unmounts at that
moment the type vanishes, so it keeps rendering after `onDone`. Finish it one
of two ways:

**a) Cross-fade to a hero `<h1>`.** The hero renders its own wordmark sized to
match the intro's final frame, then the intro fades out over ~200ms. Nothing
visibly moves. Final on-screen width is
`layout.viewportW − 2 × act2Margin`, expressed in viewBox units — i.e.
`(1 − 2×24/620) × 100%` of the viewport, so about 92% width.

**b) Keep the intro as the hero's background layer** and let the page scroll
over it. Simpler, but then drop `aria-hidden` from the SVG and move the real
`<h1>` inside it.

(b) is less code; (a) is better if the hero wordmark needs to be selectable
text or respond to scroll.

## Not yet built

The background photo or video crossing in behind the type during act two.
The intro currently ends on the flat `--field` green. Adding it means a layer
under the SVG whose opacity rides the same act-two progress, and a scrim —
hairline Didot serifs over a photograph will disappear wherever the image goes
light.
