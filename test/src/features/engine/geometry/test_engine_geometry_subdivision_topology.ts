import { test_engine_geometry_subdivision_topology as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_subdivision_topology.test";

/**
 * `buildSubdivisionTopology(vertexCount, faceOffsets, faceVertices,
 * sharpnessOf)` numbers edges by first appearance, walks each vertex fan from a
 * boundary corner, sets boundary edges to sharpness 10, and refuses anything
 * that is not an oriented manifold.
 *
 * Fixture: two quads [0, 1, 4, 3] and [1, 2, 5, 4] of the 3 x 2 vertex grid,
 * interior sharpness 0.5.
 *
 * Scenarios:
 *
 * 1. Edges 0-1, 1-4, 4-3, 3-0, 1-2, 2-5, 5-4, the shared 1-4 used by corners 1 and
 *    7 at sharpness 0.5, the rest at 10; corner edges [0, 1, 2, 3, 4, 5, 6,
 *    1].
 * 2. Vertex 0's fan is corner 0 with edges [0, 3]; vertex 1's starts at the
 *    boundary corner 4 and turns to corner 1, with edges [4, 1, 0].
 * 3. A third face on edge 0-1 ("more than two faces"), two faces running 0-1 the
 *    same way ("traverse edge 0-1 in the same direction"), an unused vertex 3
 *    ("belongs to no face") and two triangles meeting only at vertex 0 ("joins
 *    more than one fan") are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names first edge appearance, boundary and interior sharpness, oriented fans and invalid adjacency.
 * @evidence contracts/development/testing.md#behavioral-verification Builds topology on two explicit quads and checks the edge, corner and vertex relationships, then changes one malformed incidence at a time.
 * @evidence contracts/development/testing.md#independent-expectations The written corner order fixes all seven edge identities, the shared edge and the open fan start. Boundary edges have one incidence and the two shared traversals are opposite.
 */
export function test_engine_geometry_subdivision_topology(): void {
  verify();
}
