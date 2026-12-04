import { test_motions_compose_joint_timing_agreement as verify } from "../../../../../packages/motions/src/internal/authored-motion-timing/test_motions_compose_joint_timing_agreement.test";

/**
 * `agreeMotionJointTiming` agrees a mutual act's phases from each role's needs:
 * the first phase ends at the latest role's own set-out second plus its need,
 * and every later phase lasts the longest need of it, so a role that sets out
 * earlier spends its first phase waiting.
 *
 * Stored inputs: the helped person sets out at 2.0 s needing 0.55, 0.55 and 0.5
 * s for `clasped`, `standing` and `seated`; the helper sets out at 2.2 s
 * needing 0.9, 0.4 and 0.6 s.
 *
 * Scenarios:
 *
 * 1. `clasped` runs from 2.0 to max(2.0 + 0.55, 2.2 + 0.9) = 3.1 s, so the helped
 *    person's first phase is 1.1 s, 0.55 s of it waiting; `standing` ends at
 *    3.1 + 0.55 = 3.65 s and `seated` at 3.65 + 0.6 = 4.25 s; each role's
 *    set-out second is kept.
 * 2. A phase only one role names follows its predecessor in that role's list and
 *    lasts that role's need: `turned` 0.3 s between `clasped` and `standing`.
 * 3. Two roles that list shared phases in different orders, and a negative need,
 *    are refused as `parameter` on `needs`.
 */
export function test_motions_compose_joint_timing_agreement(): void {
  verify();
}
