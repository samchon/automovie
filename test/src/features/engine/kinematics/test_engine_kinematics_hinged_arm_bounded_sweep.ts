import { test_engine_kinematics_hinged_arm_bounded_sweep as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_hinged_arm_bounded_sweep.test";

/**
 * Certified interval bounds spare work in the cold swivel sweep while keeping
 * its bucket order, first of equals, and fallback for illegal candidates.
 *
 * Scenarios:
 *
 * 1. Two legal plateaux at [40, 42] and [200, 202] have deviations 1.25
 *    and 1.5 in the same unit bucket. The second key prefers the latter.
 *    Swivel 200 is the first equal answer there. Distant brackets need no
 *    individual bounds or candidates.
 * 2. A ROM refusal covers the second plateau. If the first plateau is legal,
 *    swivel 40 answers. If every candidate overshoots, the unrestricted
 *    search returns the least overshoot at 200.
 * 3. A legal off-grid incumbent at 180.5 scores zero, outside any refined
 *    minimum. The search must still return its own answer at 200.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two equal-bucket plateaux, range and incumbent decisions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the prepared articulation with one reachable branch and counts interval bounds and scored candidates through public props.
 * @evidence contracts/development/testing.md#independent-expectations The two piecewise linear costs give exact interval floors and known first-of-equals swivels. The certified refusal and isolated incumbent distinguish the complete search from a filtered or seed-only return.
 */
export function test_engine_kinematics_hinged_arm_bounded_sweep(): void {
  verify();
}
