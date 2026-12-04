import { test_engine_geometry_bounded_displacement as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_bounded_displacement.test";

/**
 * `solveBoundedDisplacement` finds the least mass-weighted travel in [0, upper]
 * meeting every affine contact row, adding grouped rows round by round while
 * keeping all original rows; independent coordinates stay at zero.
 *
 * Expectations: intersections of axis bounds or the diagonal y = x; travel
 * within 1e-6, every row within the tolerance 1e-7.
 *
 * Scenarios:
 *
 * 1. No rows: (0, 0) with no numerical solve (status null).
 * 2. X >= 0.5, x >= 1, y >= 2, y >= 1 in one group: (1, 2) in two rounds; a
 *    one-round budget refuses ("rounds 1").
 * 3. X >= 1, then y - x >= 0 (clear at zero, violated after), x <= 2 and an empty
 *    row: (1, 1).
 * 4. X >= 4 beyond the cap 3 refuses ("status 2"); a residual below the
 *    tolerance's reach refuses ("did not converge").
 * 5. Masses (1, 4, 2) under caps 1 with 0 x0 + x1 >= 1: x1 reaches 1 and x0, x2
 *    stay exact zeros; the input stays unchanged; 1e-8 x1 >= 1e-8 under
 *    tolerance 1e-13 keeps its coupling (x1 = 1).
 * 6. A constant row (no or zero weights) requiring 1 refuses ("constant rows");
 *    requiring 0 it gives zeros.
 * 7. Tolerances 0 and -1, budgets 0 and -1, masses (0, 1) and (-1, 1), one cap, a
 *    negative cap and index 2 refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes grouped contact iteration, feasible least travel, independent coordinates and distinct admission or solve failures.
 * @evidence contracts/development/testing.md#behavioral-verification Solves small bounded systems and verifies actual travel, row residuals, round count, zero coordinates and source preservation.
 * @evidence contracts/development/testing.md#independent-expectations Axis bounds and the diagonal y = x determine the smallest nonnegative travel. An upper cap below a required lower bound is infeasible. A coordinate with no coupling stays at zero.
 */
export function test_engine_geometry_bounded_displacement(): void {
  verify();
}
