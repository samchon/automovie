import { test_engine_geometry_solid_vector as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_vector.test";

/**
 * The solid operators use vector sums, products, unit vectors and the 3 x 3
 * and 2 x 2 Cramer solves. Their general linear solve uses partial pivoting
 * through `AutoMovieEngineMath.solveLinearSystem`.
 *
 * Scenarios:
 *
 * 1. Add, sub, scale, combine, dot, cross and norm on (1, 2, 3) and (4, -5, 6):
 *    (5, -3, 9), (-3, 7, -3), (2, 4, 6), (9, -8, 15) for 1 a + 2 b, 12, (27, 6,
 *    -13), sqrt 14; combine of none is 0; unit of (0, 3, 4) is (0, 0.6, 0.8),
 *    of zero null.
 * 2. Columns (2,0,0), (1,3,0), (0,1,4) with b = (5, 7, 8): back substitution of 4
 *    x2 = 8, 3 x1 + x2 = 7, 2 x0 + x1 = 5 gives (5/3, 5/3, 2); coplanar columns
 *    give null.
 * 3. [[2, 1], [1, 3]] x = (3, 5) gives (0.8, 1.4), the unsymmetric [[2, 1], [4,
 *    3]] x = (3, 10) gives (-0.5, 4); [[1, 2], [2, 4]] null.
 * 4. A 4 x 4 system whose first pivot is 0 (needs a row swap) is solved to its
 *    known x = (1, -2, 3, 0.5); a dependent system gives null.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names vector operations, zero-unit refusal, explicit linear systems and pivot or singular outcomes.
 * @evidence contracts/development/testing.md#behavioral-verification Uses vector and solve operations on written 2 by 2, 3 by 3 and 4 by 4 systems and checks exact or bounded known answers.
 * @evidence contracts/development/testing.md#independent-expectations Components come from the written integer arithmetic. Back substitution gives the triangular result, and the general system is constructed for the stated solution with one required row swap.
 */
export function test_engine_geometry_solid_vector(): void {
  verify();
}
