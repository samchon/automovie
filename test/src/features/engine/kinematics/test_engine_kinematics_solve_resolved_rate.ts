import { test_engine_kinematics_solve_resolved_rate as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_solve_resolved_rate.test";

/**
 * Square instantaneous differential kinematics with physical row units.
 *
 * Scenarios:
 *
 * 1. An upper-triangular three-coordinate equality has rate (3,-2,1). Its infinity
 *    condition is 93/20, from the hand-written inverse rows (1/2,-1/8,3/20),
 *    (0,1/4,-1/10), (0,0,1/5).
 * 2. A metre task row and radian task row give rate (3,-2) rad/s. Converting them
 *    to millimetres/milliradians while converting their physical row scales
 *    preserves that rate and condition 4. The scaled first column forces a row
 *    swap on this successful solve.
 * 3. For 3*qdot=1, binary64 qdot is 1/3. Its true stored-value residual is -2^-54,
 *    inverse defect 2^-54 and both backward errors 2^-55. These nonzero
 *    expectations detect fabricated zero diagnostics.
 * 4. Distinguish unsupported input, singular pivots, and finite input whose row
 *    scaling, solution or diagnostic arithmetic cannot be represented.
 * 5. Inputs stay unchanged and editing returned arrays cannot affect a later solve
 *    of the same physical equality.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers physical row scaling, compensated residual reports, finite admission, unrepresentable arithmetic and result ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares fixed physical row scales and solves explicit square equalities, unit conversions, malformed data, and values that overflow or underflow during computation. It edits one result and re-runs the original equality.
 * @evidence contracts/development/testing.md#independent-expectations The upper triangular inverse gives condition 93/20 and the mixed rows give (3, -2) at either scale. The stored binary64 third has residual -2^-54. Hand-picked extreme ratios separate invalid input, lost finite arithmetic and singular pivots.
 */
export function test_engine_kinematics_solve_resolved_rate(): void {
  verify();
}
