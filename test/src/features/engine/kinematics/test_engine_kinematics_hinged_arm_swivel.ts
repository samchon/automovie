import { test_engine_kinematics_hinged_arm_swivel as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_hinged_arm_swivel.test";

/**
 * `AutoMovieEngineHingedArmSwivel` solves a two-segment chain whose mid joint
 * is a hinge: `branches` gives the hinge angles whose span is the target's
 * distance (the law of cosines, stopped at the range), `pose(chain, theta)` the
 * chain at a hinge angle for any swivel about the root-to-target line, and
 * `read` the swivel back from the root rotation.
 *
 * Fixture: unit segments hanging along -y from a root at the origin with an
 * identity frame, the hinge about x; the effector is U (m + L e) with m = e =
 * (0, -1, 0), U and L the returned root and mid rotations.
 *
 * Scenarios:
 *
 * 1. Target (0, -1, -1), at sqrt 2: the branches are +-pi/2 with no shortfall.
 * 2. Target (0, -2, 0): the extended rest angle 0; (0, -5, 0): 0 short by 3.
 * 3. With the range [0, pi/4] the sqrt 2 branches stop at pi/4 and 0, both short.
 * 4. At either branch every swivel 0, 37, 200 lands the effector on the target
 *    within 1e-12, and `read` returns the swivel (wrapped into (-180, 180])
 *    within 1e-9.
 * 5. A zero segment or a target at the root has no branches.
 * 6. Preparation fixes the origin, rotation, offsets and actual target before
 *    branch or pose reads. This retains the right-angle target's two branches
 *    after input edits and gives the next independent target its own geometry.
 *    Use a 64-ulp absolute allowance for unit-scale joint and FK arithmetic.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers hinge branches, stopped and degenerate chains, swivel readback and ownership across prepared targets.
 * @evidence contracts/development/testing.md#behavioral-verification Calls branches, pose, read and prepare on unit segments. It reconstructs the end point from returned rotations and repeats reads after changing source data.
 * @evidence contracts/development/testing.md#independent-expectations The law of cosines gives two right-angle branches at reach sqrt(2) and a straight chain of length two. Reach five leaves shortfall three. Independent reconstructed positions and known degree reads check the branch poses.
 */
export function test_engine_kinematics_hinged_arm_swivel(): void {
  verify();
}
