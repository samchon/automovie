import { test_archetypes_core_passage as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_passage.test";

/**
 * A passage translates its participant outlines, measures the greater of their
 * margins, names the earliest conflicting route, and binds a polygon obstacle
 * to the participant's placement.
 *
 * Scenarios:
 *
 * 1. Two quarter-metre discs on crossing and offset lines. The crossing violates
 *    the half-metre margin over one analytic interval. With a unit offset the
 *    exact tangent is admitted.
 * 2. The same crossing routes a refusal to the later moving participant or to the
 *    sole participant when the second disc is a fixed obstacle.
 * 3. A rectangle grows by its own margin on all four sides. Two reads in reverse
 *    time order follow its world placement. A separately rounded steering
 *    footprint is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the planar footprints, clearance threshold, route refusals and the obstacle's local and world frames.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `conflicts`, `admit` and `obstacle` directly. The cases detect summed margins, wrong refusal routes, unordered conflicts, missing corners and a frozen obstacle.
 * @evidence contracts/development/testing.md#independent-expectations Two quarter-metre radii and the greater half-metre margin require one metre between centres, giving the crossing interval from 1 to 3 seconds. Offsetting the four rectangle edges by a quarter metre gives each signed corner. At one metre per second from X = -2 m, the obstacle reaches X = 1 m at 3 s and X = -1 m at 1 s. Forty halvings bound the timing error and 32 machine epsilons allow rounding in the bounded coordinate operations.
 */
export function test_archetypes_core_passage(): void {
  verify();
}
