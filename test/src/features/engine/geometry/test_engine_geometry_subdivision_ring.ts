import { test_engine_geometry_subdivision_ring as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_subdivision_ring.test";

/**
 * `stepSubdivisionRing(ring)` refines a quad one-ring to its centre child's
 * one-ring; `subdivisionRingEigenbasis(ring)` reads the limit point and tangent
 * plane from the ring matrix's dominant left eigenvectors.
 *
 * Fixture: the regular valence-4 ring with centre (0, 0, 1), edge neighbours
 * (1,0,0), (0,1,0), (-1,0,0), (0,-1,0) and diagonals (1,1,0), (-1,1,0),
 * (-1,-1,0), (1,-1,0).
 *
 * Scenarios:
 *
 * 1. Smooth: child diagonal 0 is (C + E0 + D0 + E1) / 4 = (0.5, 0.5, 0.25), edge 0
 *    is (0.5, 0, 0.375), the centre (0, 0, 0.5625); sharpness [2, 0, 2, 0]
 *    decays to [1, 0, 1, 0].
 * 2. Creased along edges 0 and 2 (sharpness 10): those edge points are the
 *    midpoints (0.5, 0, 0.5), and the centre takes 3/4 C + 1/8 (E0 + E2) = (0,
 *    0, 0.75).
 * 3. The smooth ring's limit is (16 C + 4 sum E + sum D) / 36 = (0, 0, 4/9) within
 *    1e-12, and its tangents span the xy plane: their unit cross product is (0,
 *    0, +-1) within 1e-9.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the regular one-ring step, persistent crease, decaying sharpness and eigenbasis limit.
 * @evidence contracts/development/testing.md#behavioral-verification Steps actual smooth and creased one-rings, then computes the limit point and tangent frame for the regular ring.
 * @evidence contracts/development/testing.md#independent-expectations The stated Catmull-Clark averages give the diagonal, edge and centre points. The smooth valence-four limit gives centre z = 4/9, and symmetry leaves an XY tangent plane.
 */
export function test_engine_geometry_subdivision_ring(): void {
  verify();
}
