import { test_engine_geometry_triangulate_region as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_triangulate_region.test";

/**
 * `AutoMovieEnginePlanarRegion.triangulate({ outer, holes }, label)` lays a
 * planar region out canonically and ear-clips it, naming the region `label` in
 * diagnostics.
 *
 * Scenarios:
 *
 * 1. A clockwise unit square: points reversed to (1,0), (1,1), (0,1), (0,0),
 *    source indices [3, 2, 1, 0], area 1, triangles [3, 0, 1, 1, 2, 3].
 * 2. A two-point ring labelled "wall" is refused as "wall outer ring needs at
 *    least three points".
 * 3. A 2 m square whose bottom edge holds the point (1, 0) gives 3 triangles, none
 *    of zero area (no ear is cut at the straight corner), total area 4; with a
 *    1 m square hole in a 4 m square, every triangle winds counter-clockwise
 *    and they cover 16 - 1 = 15 m².
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names canonical winding and indices, area and deterministic ears, a straight corner, a hole, and named short-ring refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Triangulates an explicit clockwise square, a ring with a straight corner, a holed square and a malformed wall ring, and examines full emitted indices, oriented triangle areas or diagnostic text.
 * @evidence contracts/development/testing.md#independent-expectations The square reverses to the stated counterclockwise order without changing area 1. A straight corner cannot form a positive-area ear. An outer area 16 minus a hole's 1 leaves 15. A two-corner ring has no polygon interior and must be refused.
 */
export function test_engine_geometry_triangulate_region(): void {
  verify();
}
