import { test_engine_geometry_feature_edges as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_feature_edges.test";

/**
 * `measureFeatureEdges` finds a welded mesh's sharp bends (30 degrees or more),
 * independent of how finely flat faces are tessellated; the convex distance
 * (`featureEdgeDistance`) follows them.
 *
 * Fixtures: the unit box from `tessellate` (24 vertices, every corner split by
 * face); the same box with every face an 8 x 8 grid of quads; a 16-segment
 * cylinder of radius 0.3 and height 1 (side facets 22.5 degrees apart); reach
 * 0.05 m.
 *
 * Scenarios:
 *
 * 1. The box has exactly 12 convex edges, each 1 m along one axis: no face
 *    diagonal is one. Its +Y face centre has no convex edge within reach
 *    (0.05); a point 0.005 m from the middle of the +Y/+X edge reads 0.005.
 * 2. The cylinder has only its 32 rim segments, convex, at |y| = 0.5.
 * 3. Measuring twice gives the same output; reach 0 throws.
 * 4. The grid box's pieces all lie on the 12 edges, convex, totalling 1 m each; at
 *    1000 fixed surface points its convex distance equals the plain box's
 *    within 1e-9, including (0.495, 0.5, -0.002) in a triangle touching the
 *    edge at one vertex only (0.005).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names welded sharp-edge classification across tessellations, rim edges, reach and reproducibility.
 * @evidence contracts/development/testing.md#behavioral-verification Measures independently generated coarse and gridded boxes and a cylinder, then compares distances on fixed faces and edge probes.
 * @evidence contracts/development/testing.md#independent-expectations Box faces have twelve unit sharp edges and flat diagonals. The cylinder's 22.5-degree wall bends lie below 30 degrees. Its two rings supply 32 qualifying side-to-cap edges.
 */
export function test_engine_geometry_feature_edges(): void {
  verify();
}
