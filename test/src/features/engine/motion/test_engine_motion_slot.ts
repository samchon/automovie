import { test_engine_motion_slot as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_slot.test";

/**
 * `AutoMovieEngineMotionSlot.admit` admits claims on declared slots by role,
 * capacity and load over half-open film-second windows.
 *
 * Scenarios:
 *
 * 1. A saddle (capacity 1) taken by one rider, then by another the second the
 *    first leaves, is admitted: half-open windows that touch do not overlap.
 * 2. Two riders overlapping on the saddle are refused as `capacity`, with the open
 *    claims and the one beyond capacity last.
 * 3. A bench seat of capacity 3 admits three overlapping sitters and refuses a
 *    fourth.
 * 4. A cart bed of load 1000 N admits two loads of 400 N and refuses a third while
 *    all three overlap, as `load`.
 * 5. A claim naming an undeclared site, or a role its slot does not list, is
 *    refused as `role`.
 * 6. The verdict does not depend on the claims' order beyond the documented tie
 *    rule: a permuted, admissible set stays admitted.
 */
export function test_engine_motion_slot(): void {
  verify();
}
