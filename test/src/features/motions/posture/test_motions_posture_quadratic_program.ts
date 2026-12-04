import { test_motions_posture_quadratic_program as verify } from "../../../../../packages/motions/src/internal/quadratic/test_motions_posture_quadratic_program.test";

/**
 * `HumanQuadraticProgram` minimises `½ xᵀPx + qᵀx` over hard and soft rows
 * (OSQP, Stellato et al. 2020), the curvature stored as its band (`p[i][j]` the
 * entry `(i, i + j)`).
 *
 * Scenarios:
 *
 * 1. Free: P = diag(2, 4), q = (−2, −8); the minimiser is −P⁻¹q = (1, 2) and the
 *    value there `½(2 + 16) − 18` = −9.
 * 2. One hard row: P = I, q = (−2, −2) under x₀ + x₁ ≤ 2; the free minimiser (2,
 *    2) is projected onto the row: (1, 1), the row's multiplier read by its
 *    key; the interior-point method finds the same point.
 * 3. A hard equality x₀ = ½ with P = I, q = 0: x = (½, 0).
 * 4. Rows x₀ ≥ 1 and x₀ ≤ 0 together are infeasible.
 * 5. A soft row x ≥ 1 of weight ½ with P = 1, q = 0: below the row the merit is
 *    `½x² + ½(1 − x)`, least at x = ½, and its value there 0.375.
 * 6. The interior-point method holds a variable one hard equality fixes: P = I, q
 *    = (−2, −2), x₀ = 0 and a soft row x₁ ≤ 1 of weight 10. The minimiser is
 *    (0, 1) with x₀ exactly 0, since no step moves a fixed variable, and the
 *    equality's multiplier is 2, the one cancelling x₀ − 2.
 * 7. The interior-point method solves a soft row of weight 10¹² beside a fixed
 *    variable: P = I, q = 0, x₁ = 0 and x₀ + x₁ ≥ 1. The penalty outweighs the
 *    curvature's pull of 1, so x = (1, 0), x₁ exactly 0. The row's growing
 *    stiffness cannot hide the fixed variable's equation.
 * 8. A soft row x ≥ 1 of weight 10¹² alone, P = 1, q = 0, solves to x = 1: the
 *    row's weight residual, read against its own terms, still ends the solve.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines quadratic minimization with hard and soft rows, objective readback and infeasibility.
 * @evidence contracts/development/testing.md#behavioral-verification Solves free, hard inequality, equality, contradictory and penalized fixtures and compares the alternative hard-row solver.
 * @evidence contracts/development/testing.md#independent-expectations Stationarity gives (1, 2) and value −9 before constraints. Projection gives (1, 1) for the hard row and the soft optimum x = 0.5 with value 0.375.
 */
export function test_motions_posture_quadratic_program(): void {
  verify();
}
