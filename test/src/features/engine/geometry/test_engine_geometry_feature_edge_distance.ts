import { test_engine_geometry_feature_edge_distance as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_feature_edge_distance.test";

/**
 * `measureFeatureEdges` signs each sharp edge convex or concave, and
 * `featureEdgeDistance` measures a surface point to the nearest of each sign,
 * capped at the reach.
 *
 * Fixture: the L profile (0,0), (2,0), (2,1), (1,1), (1,2), (0,2) extruded 1 m
 * along z, wound outward, every side and cap split into unit squares meeting
 * vertex to vertex; reach 0.05 m.
 *
 * Scenarios:
 *
 * 1. 22 feature edges: one concave, the vertical crease at x = 1, y = 1; 21 convex
 *    (5 outer vertical corners and 16 unit cap rim edges).
 * 2. On the inner face x = 1, 0.01 m from the crease, the concave distance is 0.01
 *    within 1e-9.
 * 3. On the outer face x = 2, 0.02 m below the top rim, the convex distance is
 *    0.02 and the concave one is capped at the reach.
 * 4. A triangle index past the mesh throws.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the L-prism crease classes, nearest sign-aware distances and invalid triangle address.
 * @evidence contracts/development/testing.md#behavioral-verification Measures real mesh feature edges and queries distance at known offsets on inner and outer faces, then submits an out-of-range index.
 * @evidence contracts/development/testing.md#independent-expectations The reflex corner at (1, 1) generates the sole concave edge. The rim and outer corners supply convex edges. The declared offsets are 0.01 and 0.02, with distant classes capped at reach.
 */
export function test_engine_geometry_feature_edge_distance(): void {
  verify();
}
