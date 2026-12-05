import { test_engine_geometry_construction_split as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_split.test";

/**
 * A `split` node realizes one open end of its host as two children's loops
 * along a shared seam chord, each spanned to its child's rail by a band that
 * copies both sides' 2-jets, the whole skin watertight.
 *
 * Fixture (metres, the `DOWN` frame: chart u = +x, v = +y, stations advancing
 * along -z): the host `trunk` is the body of revolution whose radius is 0.025
 * times sqrt(1 - (s / 0.08)^2) over the stations [-0.06, 0.03], open at both
 * ends; its top end (station 0.03, z = -0.03) is split along the seam [0, pi],
 * the chord on y = 0. The children `leg.a` and `leg.b` hang from z = -0.03 with
 * axes at y = 0.0105 and y = -0.0105, radius 0.008 + 0.002 (2 s / 0.08 - 1)^2
 * over [0, 0.08]; each rail is 0.03 m into its child. Columns 32, rows 4.
 *
 * Scenarios:
 *
 * 1. No diagnostic; the body's faces are exactly the host, both children and both
 *    bands (five).
 * 2. Host arc (columns 0 to 16 of each band): the band's station-0 point is the
 *    host's knot circle at the column's host phase, (R cos phi, R sin phi, -30)
 *    mm with R = 25 sqrt(1 - (30 / 80)^2), within 1e-6 mm, and its cross
 *    direction and curvature equal the host's within 1e-9.
 * 3. Chord (columns 17 to 31): the station-0 point is on the straight chord
 *    between the arc's end points at the column's share, within 1e-6 mm; the
 *    station derivative points (0, 1, 0) for band a (arc on y > 0) and (0, -1,
 *    0) for band b, and the second derivative vanishes.
 * 4. Child rail (station L, every column): the band's point lies on the child's
 *    knot circle at 30 mm (z = -60 mm, radius 8.125 mm about its axis) within
 *    1e-6 mm, with the child's cross direction and curvature within 1e-9.
 * 5. Shared boundary identity: the chord's inner points are the same ids in both
 *    bands' start cycles (a's column k is b's 48 - k), each arc's end corner is
 *    the other band's start corner, the host's end cycle holds exactly both
 *    arcs' points, and each child's rail cycle exactly its band's end-cycle
 *    points.
 * 6. The skin is watertight: every edge in exactly two triangles except those on
 *    the free ends (z = 0.06 and z = -0.11 m), and none in more.
 * 7. A crease window [pi/4, pi/2] with transition pi/8 on band a: the band arrives
 *    along its column chord at column 6 (more than 0.01 rad from the child's
 *    direction) and with the child's own 2-jet at columns 0, 1 and 11 to 16.
 * 8. Refusals: a seam [pi, 0] is refused naming the seam; a rail of 0.5 m outside
 *    the child leaves one diagnostic on the split and only the host with no
 *    cycle; a child whose rail ring's centroid lies outside its loop (both on y
 *    = +0.0105) is refused with the loop's turn.
 * 9. Reading the arc against the host's station 0 instead does not agree, so the
 *    check of scenario 2 is not vacuous.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes split-loop geometry, station jets, aliased seam identities, free-end topology and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the host and two children, samples band ends and seam rulings, and checks the actual cycles, edge incidence and three rejected input classes.
 * @evidence contracts/development/testing.md#independent-expectations The host and child radius laws determine their rails at 30 mm. The chord is linear with zero second derivative. Shared chord corners coincide by identity and a closed interior edge has two incident triangles.
 */
export function test_engine_geometry_construction_split(): void {
  verify();
}
