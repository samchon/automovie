import { test_engine_geometry_construction_join_arc as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_join_arc.test";

/**
 * A merge join traced by the curve's own arclength puts its traced points on
 * both surfaces at uniform arclength, with its rails standing at their chords.
 *
 * Construction: a post of radius 0.015 m merged square onto a beam of radius
 * 0.03 m under the arc parameter, rail width 6 mm, chord 1e-4.
 *
 * Scenarios:
 *
 * 1. The realization records no diagnostic and has the join `blend.post`.
 * 2. Every traced point lies on both cylinders within the realized sections'
 *    spline bound; the same points read on a beam 1 mm wider do not.
 * 3. Consecutive traced points stand at equal chords round the loop, each within 1
 *    percent of their mean.
 * 4. Both rails stand 6 mm from the curve (within 1e-6 of the beam's radius).
 * 5. A point seed is a tagged success in millimetres and equal search shares are a
 *    tagged premise failure, both before any surface is evaluated.
 * 6. Chord and station widths are tagged successes in millimetres, and a host
 *    station width is the first refused premise.
 * 7. A declared contact port preserves this admitted merge exactly.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the cylinder geometry, chords and optional contact-port path.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the public realization of the same analytic construction with and without contact-port clearance.
 * @evidence contracts/development/testing.md#independent-expectations The radii, prescribed chords and unchanged mesh distinguish a merge from a replacement of an already admitted joint.
 */
export function test_engine_geometry_construction_join_arc(): void {
  verify();
}
