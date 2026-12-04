import { test_engine_geometry_subdivision_bending_rows as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_subdivision_bending_rows.test";

/**
 * `subdivisionBendingRows(level)` gives the frozen-metric bending residual rows
 * M^(-1/2) C of a quad level (cotangent stiffness C over barycentric mass M,
 * each quad split along its 0-2 diagonal), scaled so all squared entries sum to
 * the vertex count.
 *
 * Fixture: the flat 3 x 3 vertex grid of four unit quads.
 *
 * Scenarios:
 *
 * 1. Every row sums to zero (constants carry no bending).
 * 2. The interior vertex 4's row annihilates the linear fields x and y.
 * 3. The squared entries sum to 9.
 * 4. A quad with a repeated position is refused ("degenerate triangle").
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names cotangent stiffness, barycentric mass normalization, affine fields and malformed mesh refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Admits a quad cage and observes the frozen rows' sums, response to x and y, squared population and degenerate-triangle rejection.
 * @evidence contracts/development/testing.md#independent-expectations A constant field gives zero bending. The regular Cartesian interior has cancelling linear coordinate differences, and the prescribed squared row norm equals nine vertices.
 */
export function test_engine_geometry_subdivision_bending_rows(): void {
  verify();
}
