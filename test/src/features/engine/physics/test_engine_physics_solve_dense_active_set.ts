import { test_engine_physics_solve_dense_active_set as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_solve_dense_active_set.test";

/**
 * The dense solver returns the minimizer of a strictly convex program `min 1/2
 * x^T H x - h^T x` subject to `A x <= b`, the one an exhaustive
 * Karush-Kuhn-Tucker enumeration finds, so its change of variables onto the
 * identity-objective dual active-set method is exact.
 *
 * Scenarios:
 *
 * 1. Sixty seeded random programs, four variables, a symmetric positive definite H
 *    = M M^T + 0.1 I and six rows feasible at a random point: the solver's
 *    minimizer matches the enumeration's within 1e-7.
 * 2. Rows x0 <= -1 and -x0 <= -1 are infeasible: null.
 * 3. An indefinite H: null.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the dense constrained quadratic minimum and failure on infeasibility or an indefinite Hessian.
 * @evidence contracts/development/testing.md#behavioral-verification Solves 60 seeded, feasible four-variable programs and two explicitly invalid programs.
 * @evidence contracts/development/testing.md#independent-expectations Exhaustive KKT enumeration independently identifies each solution within 1e-7. Opposing x ≤ -1 and x ≥ 1 constraints prove the empty case.
 */
export function test_engine_physics_solve_dense_active_set(): void {
  verify();
}
