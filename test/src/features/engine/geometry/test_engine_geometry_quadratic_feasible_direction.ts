import { test_engine_geometry_quadratic_feasible_direction as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_quadratic_feasible_direction.test";

/**
 * `solveQuadraticProgram` on semidefinite feasible-direction problems returns a
 * complete KKT certificate and tells a normal multiplier from an abnormal one.
 *
 * Certificate: status 1, rows violated by at most 1e-7, |dual x slack| <= 1e-7,
 * duals >= -1e-7 and the Lagrangian gradient within 1e-7 of zero.
 *
 * Scenarios:
 *
 * 1. Curved boundary: min (d1^2 + d2^2) / 2 + gamma with -d1 <= gamma and -d2 <=
 *    gamma has d = (1/2, 1/2), gamma = -1/2, objective -1/4; steps 0.25, 0.5
 *    and 1 along d stay inside x^2 - y < 0.
 * 2. Normal optimum of F = x, g = -x <= 0: zero direction, duals (1/2, 1/2).
 * 3. Abnormal singleton F = -x, g = x^2 <= 0: zero direction with the objective
 *    multiplier 0 and the constraint's 1.
 * 4. The curved rows reordered, one duplicated and scaled by 2: the same optimum
 *    within 1e-6.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names feasibility, complementarity and stationarity, the curved optimum and normal versus abnormal multipliers.
 * @evidence contracts/development/testing.md#behavioral-verification Solves the actual semidefinite programs and checks every certificate, including rearranged and duplicate scaled rows.
 * @evidence contracts/development/testing.md#independent-expectations Eliminating gamma gives the curved optimum (1/2,1/2,−1/2). At the abnormal singleton the objective multiplier is zero and the constraint supplies one.
 */
export function test_engine_geometry_quadratic_feasible_direction(): void {
  verify();
}
