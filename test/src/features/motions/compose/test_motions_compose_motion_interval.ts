import { test_motions_compose_motion_interval as verify } from "../../../../../packages/motions/src/internal/phase-clock/test_motions_compose_motion_interval.test";

/**
 * `AutoMovieMotionInterval` reads progress over a window: `linear` is the
 * clamped uniform share, `progress` its minimum-jerk share `10u³ − 15u⁴ + 6u⁵`
 * (Flash and Hogan 1985), and `motionClock.prepare` reads the same over a
 * clock's named window.
 *
 * Scenarios:
 *
 * 1. Over 1 to 3 s: 0 before, ¼ at 1.5 s, 1 after; the minimum-jerk share of ¼ is
 *    0.103515625.
 * 2. A window of no length steps at its close.
 * 3. A named window of a clock (`reach` at 0.5 s to `hold` at 2.5 s) reads the
 *    same as its seconds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names clamping before and after, quarter-window minimum jerk, a zero-length step and a prepared named interval.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AutoMovieMotionInterval linear and progress with authored seconds and queries motionClock.prepare's named-window reader on one clock.
 * @evidence contracts/development/testing.md#independent-expectations Both interior inputs are one quarter of their windows. The quintic at one quarter gives 0.103515625. Equal endpoints switch to share 1 exactly at the shared second.
 */
export function test_motions_compose_motion_interval(): void {
  verify();
}
