import { test_engine_geometry_mesh_extract as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_extract.test";

/**
 * `AutoMovieEngineMeshExtract` reads exact plane sections off a triangle mesh and
 * reduces a dense line to the fewest cubic Hermite knots within a tolerance.
 *
 * Mesh: the cube [0, 10]^3 mm in twelve triangles; frame: the world axes at the
 * origin, stations along z (axis 2).
 *
 * Scenarios:
 *
 * 1. `outline` at z = 5: one station 5 with eight edge crossings chained into one
 *    closed loop of eight points (the four corners and the four edge midpoints
 *    where the face diagonals cross), which is also the outer boundary, no
 *    flag, and the extremes along +a, +b, -a, -b of reach 10, 10, 0, 0, and
 *    along the diagonal +a+b of reach 10 sqrt 2 (to the corner (10, 10)).
 * 2. A single triangle (0,0,0), (10,0,0), (0,10,10) cut at z = 5 gives one segment
 *    that cannot close: the sample is flagged "open".
 * 3. `reduce` of the straight dense run (0,0) to (4,4) at tolerance 0.01 keeps
 *    only its two ends with slope 1 and zero error; the tent (0,0), (1,1),
 *    (2,2), (3,1), (4,0) keeps its peak as well: indices 0, 2, 4.
 * 4. Reusing a prepared outline on the triangle at z = 2 retains its cut flags.
 *    The same station has jump flags only in a query with neighbours.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the millimetre fixtures, closed and open cuts, line reductions and prepared-query isolation.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public outline, prepared outline and reducer directly on a cube, a triangle and two polylines.
 * @evidence contracts/development/testing.md#independent-expectations Cube face diagonals determine the section vertices. The triangle has open ends and its +b reaches at stations 1, 2 and 9 give a middle departure of 2 - (1 + 9) / 2 = -3 mm. The straight line and tent distinguish removable samples from the retained peak.
 */
export function test_engine_geometry_mesh_extract(): void {
  verify();
}
