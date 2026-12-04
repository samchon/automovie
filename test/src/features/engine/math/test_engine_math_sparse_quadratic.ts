import { test_engine_math_sparse_quadratic as verify } from "../../../../../packages/engine/src/math/test_engine_math_sparse_quadratic.test";

/**
 * Clarabel's basic_qp.rs feasible problem and numeric updates on its graph.
 *
 * Scenarios:
 * 1. The active sum and upper bound give (0.3, 0.7) and cost 1.88.
 * 2. Rewrite a finite bound in place and keep the unrestricted minimum on
 *    the equality, (0.25, 0.75) at cost 1.875.
 * 3. Remove that equality by clearing both finite sides, then restore it.
 * 4. Rewrite each of the Hessian, constraint matrix and linear objective
 *    in place. Each change must reach the numeric solver.
 * 5. Change P, A and the bounds. The equality fixes x+y=1 and the
 *    unconstrained minimum on that line is x=y=0.5 with cost 1.5.
 * 6. Restore the first problem after infeasible and unbounded solves.
 * 7. Swap an upper-only row for a lower-only row of the same size, clear
 *    both bounds, then restore the first side on the same prepared pattern.
 * 8. Open a fixed row into a finite interval and fix it again without
 *    removing either endpoint.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the coefficient, right-hand-side and bound-side updates and their expected effect on primal and objective values.
 * @evidence contracts/development/testing.md#behavioral-verification Read primal solutions, objective values and refusals through the prepared solver while updating coefficients and bound sides.
 * @evidence contracts/development/testing.md#independent-expectations The one-variable objective is `(x - 2)^2 - 4`; its minimiser is the permitted point nearest 2 for each interval.
 */
export function test_engine_math_sparse_quadratic(): void {
  verify();
}
