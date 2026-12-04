import { test_engine_geometry_extrude_profile as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_extrude_profile.test";

/**
 * `extrudeProfile` extrudes a convex profile into one closed prism centred on
 * its depth.
 *
 * Fixture: the 2 m procedural test square, depth 0.5 m.
 *
 * Scenarios:
 *
 * 1. 8 vertices and 12 triangles, z from -0.25 to 0.25, watertight, volume 2 x 2 x
 *    0.5 = 2 within 1e-12; it rebuilds to the same numbers.
 * 2. The same corners in a bow-tie order extrude to the same prism (their hull).
 * 3. The primitive box tessellation (2 x 2 x 0.2) keeps its 24 vertices and 12
 *    triangles.
 * 4. A nonpositive depth ("must be > 0"), three collinear points ("three
 *    non-collinear points"), an interior point and an L-shaped concave profile
 *    ("must be convex") are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names prism counts, depth and volume, input reordering, unchanged box geometry and invalid cases.
 * @evidence contracts/development/testing.md#behavioral-verification Extrudes the convex square and reordered input, reads the emitted buffers and topology, and exercises depth and convexity refusals.
 * @evidence contracts/development/testing.md#independent-expectations The square prism has volume 2 and centred z limits ±0.25. Two quads for its ends and four side quads give 12 triangles. Its vertex set is unaffected by order.
 */
export function test_engine_geometry_extrude_profile(): void {
  verify();
}
