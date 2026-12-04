import { test_engine_kinematics_solve_two_bone_ik as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_solve_two_bone_ik.test";

/**
 * `prepareSolveTwoBoneIK` prepares a reader that gives the joint bend and the lift of the upper bone for a
 * two-bone chain reaching a distance, by the law of cosines, clamping the
 * distance to `|upper - lower| .. upper + lower`.
 *
 * Scenarios:
 *
 * 1. Bones 3 and 4 reaching 5: bend acos(0) = 90, lift acos(3/5) = 53.1301...
 * 2. Fully stretched at 7: bend 180, lift 0, unclamped.
 * 3. Reaching 10 clamps to 7, flagged clamped.
 * 4. Fully folded at 1: bend 0, lift 180.
 * 5. A non-positive bone length is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers interior, stretched, clamped and folded triangles and refusal of zero upper length.
 * @evidence contracts/development/testing.md#behavioral-verification Calls solveTwoBoneIK with literal lengths and requested endpoint distances, and checks degree outputs or the specific error.
 * @evidence contracts/development/testing.md#independent-expectations The 3-4-5 triangle gives bend 90 and lift acos(3/5). The feasible distance endpoints are one and seven, where folded and straight angles follow the collinear geometry.
 */
export function test_engine_kinematics_solve_two_bone_ik(): void {
  verify();
}
