import { test_engine_kinematics_hinged_arm_lazy_overshoot as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_hinged_arm_lazy_overshoot.test";

/**
 * A score whose overshoot is read lazily under a certified lower bound
 * (`floor`) and a cheaper legality test (`positive`) chooses what the same
 * score read at once chooses, and reads fewer overshoots
 * (`hingedSwivelAhead`).
 *
 * Scenarios, two one-metre segments, a grid of reachable targets, an
 * obstruction that refuses the mid joint inside a slab, the score preferring
 * the mid joint toward +X, cold and with a placed pole:
 *
 * 1. Every request answers the same swivel, branch and overshoot whether the
 *    overshoot is read at once or under its floor.
 * 2. The lazy reading reads fewer overshoots over the grid.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the slab obstruction, the floor and the compared answers.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public articulation entry with an eager and a lazy score and compares the answers.
 * @evidence contracts/development/testing.md#independent-expectations A floor at or above an admitted incumbent's overshoot can only lose unless the deviation wins, so the two orders choose alike.
 */
export function test_engine_kinematics_hinged_arm_lazy_overshoot(): void {
  verify();
}
