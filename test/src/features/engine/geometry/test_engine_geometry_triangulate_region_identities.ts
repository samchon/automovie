import { test_engine_geometry_triangulate_region_identities as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_triangulate_region_identities.test";

/**
 * `AutoMovieEnginePlanarRegion.triangulate` canonicalizes ring winding (outer
 * CCW, holes CW) while keeping every authored corner's source index.
 *
 * Fixture: the CCW square [-4, 4]^2, a CCW triangular hole (-3,-1), (-1,-1),
 * (-2,1) and a CW rectangular hole [1, 3] x [-1, 1]; area 64 - 2 - 4 = 58.
 *
 * Scenarios:
 *
 * 1. For all eight choices of reversing each ring: the source indices are the
 *    known permutation (the triangle reversed canonically, the others as
 *    given), the points are the canonical rings, each source index addresses
 *    its own input point, the ring spans are 0+4, 4+3, 7+4, the triangles are
 *    the same, the area is 58; overwriting a result leaves the input rings.
 * 2. A repeated call gives a fresh equal result; omitted and empty holes give 0,
 *    1, 2, 3; the triangle alone gives indices and triangles 0, 1, 2; two
 *    points are refused ("needs at least three points").
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names all winding combinations, identity and fresh output, multiple holes and short controls.
 * @evidence contracts/development/testing.md#behavioral-verification Triangulates the same three rings with all reversal choices, verifies each source address and mutates one result to check ownership.
 * @evidence contracts/development/testing.md#independent-expectations The ring populations have counts 4, 3 and 4 in canonical order. Areas 64, 2 and 4 give 58. Reversals change local source order while canonical output stays fixed.
 */
export function test_engine_geometry_triangulate_region_identities(): void {
  verify();
}
