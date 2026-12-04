import { test_engine_motion_cycle_stride_pairs as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_cycle_stride_pairs.test";

/**
 * A gait table gives each effector one stance window per turn regardless of
 * how many pairs it has. Those windows determine the displayed supports.
 *
 * Scenarios:
 *
 * 1. A single pair alternates its two feet. The two-pair Cheetah trot keeps
 *    its left-front/right-hind and right-front/left-hind groups and offsets.
 * 2. Three and four pairs in alternating groups keep exactly three and four
 *    feet planted respectively, including at touchdown and lift-off.
 * 3. Five pairs step from hind to front with an eighth-turn lag. Stances
 *    cross the stride wrap with a three-quarter-turn duty.
 * 4. Reusing an effector within one pair or across pairs identifies the
 *    repeated slot and reports that the effector may occur only once.
 *
 */
export function test_engine_motion_cycle_stride_pairs(): void {
  verify();
}
