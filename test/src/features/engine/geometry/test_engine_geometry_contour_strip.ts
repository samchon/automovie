import { test_engine_geometry_contour_strip as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_contour_strip.test";

/**
 * `tessellateContourStrip64(a, b, emit, identity?, observe?)` tiles the strip
 * between two contour boundaries with the fixed-seam path of least unsigned
 * area among those whose sheet incidence is admissible, qualifying it by vertex
 * identity.
 *
 * Oracle: `contourStripOracle.minimum` enumerates every elementary path (C(n +
 * m, n)) and keeps the admissible least area. Area tolerance 512 epsilon (n +
 * m) of the area.
 *
 * Scenarios:
 *
 * 1. Triangle/triangle, triangle/quadrilateral and quadrilateral/pentagon (20, 35
 *    and 126 paths, some refused by incidence), at scales 2^-12, 1 and 2^12, in
 *    either winding, the second boundary relabelled cyclically: the emitted n +
 *    m triangles attain the oracle's minimum with admissible incidence,
 *    qualified without timing; the area scales by the square; a rebuild emits
 *    the same point identities; inputs are unchanged.
 * 2. A square and a close, turned pentagon reach the optimum with an adjacent pair
 *    of opposing normals: valid, not a crease rule.
 * 3. Two triangles joined by a doubled slit (165 paths): qualified, admissible,
 *    the oracle's area.
 * 4. A boundary repeating a point at the same place: finite tiles remain, all of
 *    positive area, unqualified with a "zero-length physical edge" and a
 *    "Zero-area contour primitive count omitted" diagnostic.
 * 5. Empty, single and collinear boundaries, and a missing or contradictory
 *    identity ("identity"), refuse before emitting anything; unique declared
 *    identities keep the ordinary strip.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the admissible minimum-area oracle, scaled identity cases, opposite normals and refusal or omission rows.
 * @evidence contracts/development/testing.md#behavioral-verification Collects triangles and observations from the strip emitter, then checks area, incidence and retained identities or specific failures.
 * @evidence contracts/development/testing.md#independent-expectations The oracle enumerates all elementary fixed-seam paths on the small fixtures. The independently admissible minimum fixes area, and n + m fixes triangle count for a nondegenerate full strip.
 */
export function test_engine_geometry_contour_strip(): void {
  verify();
}
