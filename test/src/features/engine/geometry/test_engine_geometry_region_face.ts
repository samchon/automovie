import { test_engine_geometry_region_face as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_region_face.test";

/**
 * `AutoMovieEnginePlanarRegion.buildFace` builds one oriented +z surface of a
 * planar region, not the two coincident sides of a zero-height plane.
 *
 * Fixture: the rectangle [-2, 2] x [-1, 1] with the rectangular void [-0.5,
 * 0.5] x [-0.25, 0.25], in metres.
 *
 * Scenarios:
 *
 * 1. Eight vertices with +z normals, UVs equal to their (x, y) metres, 8 triangles
 *    all counter-clockwise from +z, open with 8 boundary edges, none
 *    degenerate.
 * 2. Both rings reversed build the same mesh.
 * 3. A self-crossing boundary is refused ("crosses itself").
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the one-sided region, winding, metre UVs, expected boundary and self-crossing refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds planar faces from two ring orderings and compares emitted normals, UVs, triangles and topology.
 * @evidence contracts/development/testing.md#independent-expectations The rectangle-with-void has eight corners and eight boundary edges. A single +z face has no reverse skin, so the boundary remains open.
 */
export function test_engine_geometry_region_face(): void {
  verify();
}
