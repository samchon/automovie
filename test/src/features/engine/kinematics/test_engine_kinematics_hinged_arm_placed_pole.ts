import { test_engine_kinematics_hinged_arm_placed_pole as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_hinged_arm_placed_pole.test";

/**
 * A cold placed fit answers at its pole where the pole is legal, whatever the
 * score prefers elsewhere on the circle: the place a completed elbow search
 * chose is searched once, by that search (`placed`).
 *
 * Scenarios, two one-metre segments reaching a point 1.58 m away, every swivel
 * legal, the score preferring the mid joint as far toward +X as it goes:
 *
 * 1. With a placed pole at each of several swivels, the cold fit answers at
 *    that swivel on its branch.
 * 2. The same request unplaced walks from the pole to the score's preference,
 *    so the placed answer is not the score's own choice.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the cold placed pole and the score that prefers another swivel.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public articulation entry with and without `placed` and reads the answered swivel.
 * @evidence contracts/development/testing.md#independent-expectations Every swivel is legal, so the documented placed contract answers the pole itself.
 */
export function test_engine_kinematics_hinged_arm_placed_pole(): void {
  verify();
}
