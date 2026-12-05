import { test_engine_geometry_solid_clip as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_clip.test";

/**
 * `AutoMovieEngineSolidClip.rail` lists the host rail of a join and `trim` cuts
 * the host faces along it.
 *
 * Fixture (`ConstructionBlendFixture`, millimetres): a beam of radius 30 mm
 * (face 0) and a post of radius 15 mm (face 1) merged once with rails 6 mm
 * wide, 48 blend columns; the rail lies wholly on the beam, a hole.
 *
 * Scenarios:
 *
 * 1. `rail` returns 48 points, one per column, each on the beam alone (face 0), at
 *    the phases 2 pi k / 48.
 * 2. Each rail point lies on the beam and stands where the mesh vertex of that
 *    point stands: the beam surface read at its chart (station, phase) is the
 *    vertex's position, and its distance from the beam's axis is 30 mm.
 * 3. The first point is (21, 0, 30): 6 mm beyond the post's radius 15 along the
 *    beam, on its top line.
 * 4. With the blend face appended to the body, `trim` of that rail on the blend
 *    face succeeds (null) and cuts exactly one cycle of kind "hole" into the
 *    beam through the rail's 48 vertices in order, with 48 chart points and 48
 *    neighbours, and none into the post or the blend face.
 * 5. With the post standing on the junction of two beams continued end to end,
 *    rail returns 50 points: 48 columns and the two crossings from one beam to
 *    the other, at the phases pi / 2 and 3 pi / 2. Each crossing names both
 *    beams, and its two charts evaluate to one point on the junction (x = 0),
 *    30 mm from the axis; 24 points lie on the left beam alone.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names rail point placement, host-only hole trimming and crossing both continued beams.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the blend body, obtains the rail, reads its host charts and trims through the returned rail vertices, including the two-beam fixture.
 * @evidence contracts/development/testing.md#independent-expectations The beam radius is 30 mm, and its first point is 15 + 6 mm along the beam. The junction adds two crossing phases beyond the original 48 columns.
 */
export function test_engine_geometry_solid_clip(): void {
  verify();
}
