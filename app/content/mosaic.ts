/* THE ROOM — the carousel behind "a Castro institution, revitalized".
 *
 * The line used to sit on empty cream, which read well but left the claim
 * asserting something the page never showed. The photographs are the
 * evidence; the line becomes their caption.
 *
 * ── one speed ────────────────────────────────────────────────────────────
 * Parallax — near tiles travelling faster than far ones — is the strongest
 * depth cue a carousel has, and it is also what makes tiles collide, because
 * different speeds guarantee they eventually cross. Spacing that holds
 * forever and parallax are mutually exclusive. Everything moves together and
 * depth reads through scale and blur instead, which was doing the work anyway.
 *
 * ── the seamless loop ────────────────────────────────────────────────────
 * One CYCLE is laid out across a width wider than the viewport, then rendered
 * twice end to end. The track slides left by exactly one cycle and resets — at
 * which point copy two is sitting precisely where copy one began, so there is
 * no seam to see. Everything below is a percentage of the CYCLE, never of the
 * viewport, or the two copies would not line up. The travel distance and the
 * cycle width are one custom property (`--cyc`) for the same reason.
 *
 * ── the corridor ─────────────────────────────────────────────────────────
 * There is no scrim behind the sentence — there was a paper haze here once and
 * it read as fog. Legibility is therefore this table's job: y is constrained
 * so every tile clears the horizontal band the text occupies, measured at
 * 39–66% of the viewport across 1280/1440/1728 with headroom to 33–71%. Four
 * tiles ride above that band, four below, and the words always sit on clean
 * paper. Nudge a y into the 33–71% range and the sentence starts vanishing
 * behind lit windows; there is no overlay left to save it.
 *
 * The portraits are up top because there is more clearance there: 297px of
 * clear height above the band against 261 below.
 *
 * Scale is part of the geometry — far paints at 0.88 and near at 1.08 about
 * each tile's centre, so a near tile needs 8% more clearance than its `w`
 * implies. The packing accounted for that; hand-editing will not.
 *
 * ── nothing is cropped ───────────────────────────────────────────────────
 * Each frame takes its photograph's own aspect ratio, straight off the file
 * via content/media.ts, and the picture is drawn contained. Frame and picture
 * are the same shape, so nothing letterboxes and no edge is lost. That is
 * also why the ratios are not written down here: they were, once, and a
 * portrait in a landscape frame showed a 3%-tall horizontal slice through its
 * middle, which is how the carousel came to read as strips of glass. */

import { photo } from "./media";
import type { MosaicTile } from "./types";

/* `caption` prints under the photograph in the gallery. Placeholder wording for
   placeholder photographs: rewrite the two together.

   Order is the art direction, and it is explicit — the earlier version dealt
   images out to planes through a sort, which meant you could not tell which
   photograph was in which frame without running it.

   mid is sharp and full size: these four are what a visitor actually reads,
   so they carry the argument — the building, then the street, then the food.
   far and near are blurred, which is forgiving of composition and merciless
   about value, so every frame below has a light source in it. */
export const MOSAIC: MosaicTile[] = [
  { image: photo("room-glasshouse"),      plane: "mid",  x:  6.6, y: -12.4, w:  7.73, caption: "Under glass" },
  { image: photo("room-frontage"),        plane: "mid",  x: 16.3, y:  74.5, w: 12.61, caption: "From the street" },
  { image: photo("room-hanging-plants"),  plane: "mid",  x: 31.1, y: -16.1, w:  8.25, caption: "Hanging plants" },
  { image: photo("room-patio"),           plane: "near", x: 44.0, y:  74.4, w: 11.85, caption: "The patio" },
  { image: photo("room-festoon-lights"),  plane: "far",  x: 50.0, y: -18.7, w:  9.39, caption: "Festoon lights" },
  { image: photo("room-mezze"),           plane: "mid",  x: 64.3, y:  71.9, w:  7.31, caption: "Mezze" },
  { image: photo("room-sunlit-table"),    plane: "far",  x: 75.2, y: -19.8, w:  9.57, caption: "A sunlit table" },
  { image: photo("room-glasshouse-dusk"), plane: "near", x: 94.8, y:  72.6, w: 12.47, caption: "The glasshouse at dusk" },
];
