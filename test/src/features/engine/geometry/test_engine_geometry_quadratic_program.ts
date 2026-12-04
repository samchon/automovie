import { test_engine_geometry_quadratic_program as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_quadratic_program.test";

/**
 * `solveQuadraticProgram` minimizes sum d_i x_i^2 / 2 + q.x over linear rows
 * lower <= a.x <= upper, returning status 1 solved, 2 primal infeasible (with a
 * Farkas witness) or 3 dual infeasible (with a descent ray).
 *
 * Expectations: two-variable optima from Lagrange multipliers, one-variable
 * ones from completing the square, residuals under 1e-7.
 *
 * Scenarios:
 *
 * 1. X0 + x1 >= 1 with equal curvatures splits 0.5, 0.5; with curvatures 1 and 4
 *    0.8, 0.2, a cap x0 <= 0.6 turns it to 0.6, 0.4.
 * 2. Curvatures 2, 8 with q = (-6, 16) and no rows: (3, -2). Zero curvature, q =
 *    -1, x in [0, 2] beside an empty row and a zero-weight row: 2. x = 2 fixed:
 *    2. q = 2 under x <= 10: -2. Mixed rows x0 >= 1, x0 + x1 = 3, x1 <= 2 with
 *    curvatures 1, 4: (2.4, 0.6).
 * 3. Repeating a solve gives the same result; overwriting a result, or a supplied
 *    initial vector, changes neither the input nor a later solve. Prepared
 *    equalities solve different endpoints against a fixed coefficient snapshot.
 * 4. A 2048-variable chain x_i = x_{i+1} in [-10, 10] with curvature 1 and q = -2
 *    solves to 2 everywhere, objective -2 x 2048, dual gap under 1e-5.
 * 5. The bounds x >= 2 and x <= 1 are infeasible (2) with signed multipliers y0 <
 *    0 < y1 that sum to zero and satisfy 2 y0 + y1 < 0; zero curvature with q =
 *    -1 is unbounded (3) with a ray x > 0.
 * 6. Near-parallel contact: x, y in [0, 1] with x + e y >= 1 + e forces x = y = 1
 *    (objective 2.5, dual gap under 1e-7) for e = 1 down to 1e-8, rows in
 *    either order; e = 0 frees y to 0; a gap of 0.1 beyond is infeasible.
 * 7. Refused: no or oversized dimensions, unequal vectors, an empty initial,
 *    negative curvature, +-1e30 linear terms, empty weights, indices -1, 1 and
 *    repeated, reversed and infinite bounds; admitted: zero curvature with
 *    bounds +-1e29 and an equality at 0 with an initial value. A
 *    zero-dimensional kernel call reports a negative setup status and the next
 *    public solve still succeeds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names solved, infeasible and unbounded certificates, residual tolerances, near-parallel binding rows and input failures.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public and kernel solvers on explicit bounded and unbounded systems and checks minimizers, residuals, Farkas witness, descent ray and repeatability.
 * @evidence contracts/development/testing.md#independent-expectations Completing squares and Lagrange multipliers give exact small solutions. Opposed x bounds are contradictory, and minimizing −x without a cap has a positive descent ray.
 */
export function test_engine_geometry_quadratic_program(): void {
  verify();
}
