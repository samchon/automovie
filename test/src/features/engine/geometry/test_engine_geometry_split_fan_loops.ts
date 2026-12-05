import { test_engine_geometry_split_fan_loops as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_fan_loops.test";

/**
 * A split with further seams (`outer`) realizes one open end of its host as
 * three children's loops side by side, each spanned to its child's rail by a
 * band, every seam shared by the two bands beside it.
 *
 * Fixture: `ConstructionSplitFan` (a host circle of radius R = 25 sqrt(1 - (30
 * / 80)^2) mm at z = -30, seam 0 the chord x = +8 mm, seam 1 the chord x = -8
 * mm enclosing it, three fingers of radius 7 mm, 32 columns, 4 rows).
 *
 * Scenarios:
 *
 * 1. No diagnostic; the body's faces are exactly the host, the three children and
 *    the three bands.
 * 2. Every band's station-0 point lies on the host's end circle (|z + 30| and the
 *    radius R within 1e-6 mm) or on a seam chord (x = +8 or x = -8 mm); the
 *    middle band has points on both chords and on both arcs, y > 0 and y < 0.
 * 3. On a seam's inner columns the two bands beside it leave the shared point
 *    along opposite directions square to the chord in the end plane, (+1, 0, 0)
 *    for the band on the side x grows and (-1, 0, 0) for the other, within
 *    1e-9.
 * 4. Without its further seam the same tree has two bands, not three.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names host arcs, the two shared chords, their oriented departures and the two-band control.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes both seam populations and classifies each emitted band origin or derivative relative to the host chart.
 * @evidence contracts/development/testing.md#independent-expectations The known end circle and fixed x = ±8 chords define every start point. The neighbouring bands depart on opposite x directions. A single seam partitions two loops.
 */
export function test_engine_geometry_split_fan_loops(): void {
  verify();
}
