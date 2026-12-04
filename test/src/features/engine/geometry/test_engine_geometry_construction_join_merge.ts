import { test_engine_geometry_construction_join_merge as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_join_merge.test";

/**
 * A merge join realizes the union of two parts: its seam lies on both surfaces,
 * its rails stand at their declared chords, and its blend meets each surface G1
 * and G2 at its rail.
 *
 * Construction: a post (radius 0.015 m, along +z) merged onto a beam (radius
 * 0.03 m, along +x), chords 0.006 m on each, chord tolerance 1e-4.
 *
 * Scenarios:
 *
 * 1. No diagnostic is recorded; every traced seam point lies on both cylinders
 *    (the Steinmetz curve) within the periodic cubic section spline's bound at
 *    16 points per section; the rails stand 0.006 m from the seam (within 1e-6
 *    of the beam radius); rails read against 0.007 m chords, and the seam
 *    against a beam 1 mm wider, fail.
 * 2. At every blend column the blend's normal matches each surface's at its rail
 *    and its normal curvature across the rail matches too, within the join's
 *    documented departure (spacing / r)^2 / 8; with the two surfaces swapped it
 *    does not.
 * 3. A historical serialized point seed with tuple chart points realizes the same
 *    seam as the named point seed.
 * 4. The same merge seeded by a search along the post's station line at phase pi /
 *    2 traces the same seam on both cylinders.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the seam, rail lengths, G1 and G2 tests, wrong-reference controls and alternative seeds.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes a merge through named, serialized and searched seeds and reads its returned seam, rail points, blend normals and cross-rail curvature.
 * @evidence contracts/development/testing.md#independent-expectations The independent cylinder equations and authored 6 mm offsets constrain seam and rails. At each rail the receiving cylinder determines its normal and normal curvature.
 */
export function test_engine_geometry_construction_join_merge(): void {
  verify();
}
