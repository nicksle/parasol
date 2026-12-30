# Porting the intro animation

The geometry lab and the site share one source of truth: `app/lib/introConfig.js`.
Four files import it — `Parasol.jsx`, `Intro.jsx`, `introTimeline.js`,
`parasolGeometry.js` — and nothing else in the intro holds a tuned number. So
porting the animation is exactly one file moving in one direction or the other.

Both directions are lossless. Nothing that is not a lab control gets dropped.

## Out of the site, into the lab

    npm run intro:copy

Puts `app/lib/introConfig.js` on the clipboard (and checks it first). In the
lab: **Port → From clipboard → Load into lab**, or paste into the box and press
Load.

Do this *before* tuning. The lab boots on its own defaults, which are the
values as of the last port — load first and every control starts where the site
actually is, so you are turning the shipping numbers rather than quietly
reverting to older ones.

## Out of the lab, into the site

**Port → Copy introConfig.js**, then in the repo:

    npm run intro:apply
    npm run verify

`apply` reads the clipboard (or a file, or stdin). It writes nothing until the
candidate has been imported as a real ES module and checked key by key, so a
truncated paste fails loudly instead of landing half a file on the site. It
prints what changed, in degrees where the value is an angle, and where it kept
the previous version.

    SHADE.lightAz      77.0° → 81.0°
    SHAPE.sag           11.9 → 14.5

## What "lossless" means here

The lab has controls for geometry, motion, ink and layout. The config also
holds things it does not draw:

- `BACKDROP` — the photo crossing in behind the type in act two
- `LOCKUP` — the hero lockup lift
- `BREAKPOINT` — where the mobile layout takes over
- every comment in the file, including the long notes on those two

On Load, all of it is captured as source text and replayed verbatim on Copy,
along with any export added to the file later. Round-tripping the shipping
config through the lab and back out is byte-identical — that is the test, and
it is the reason the Copy button is safe to paste straight over the file.

Two consequences worth knowing:

- **Comments you write in `introConfig.js` survive a port** — they are carried,
  not regenerated. The baked-in copies of them are only a fallback for a lab
  that has never imported.
- **The lab is the formatter.** A port normalises number formatting and key
  order to what the lab emits. That is why the first thing to do is Load, not
  Copy: copying from an un-loaded lab writes lab defaults over the site.

## Degrees, radians

Angles are tuned in degrees and stored in radians, written as
`(46 * Math.PI) / 180` so the tuned number stays readable in the file. The
reader accepts either form — a bare radian number is converted on the way in —
and always writes the degree expression back out.

## The one mismatch

The lab can draw tassels attached other than at the fringe; `parasolGeometry.js`
only draws `attach: 'fringe'`. The lab warns on Load if it sees anything else,
and `intro:apply` refuses to install it.

## Sanity check on its own

    npm run intro:check

Loads `app/lib/introConfig.js` and asserts every key the intro reads is present
and the right type. It runs as part of `npm run verify`.
