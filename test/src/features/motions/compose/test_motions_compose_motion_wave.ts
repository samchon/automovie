import { test_motions_compose_motion_wave as verify } from "../../../../../packages/motions/src/internal/phase-clock/test_motions_compose_motion_wave.test";

/**
 * `motionClock.prepareWave` is `n` whole cycles of `sin(2πnu)` over a clock's
 * window, grown in and out over the first and last half cycle by minimum-jerk
 * shares.
 *
 * On a linear clock with the window from 0 to 2 s and two cycles, a half cycle
 * is u = ¼.
 *
 * Scenarios:
 *
 * 1. The window's ends and its middle are still: 0 at u = 0, ½ and 1.
 * 2. At u = 3/8, past the first half cycle and before the last, the full sine
 *    `sin(1.5π)` = −1.
 * 3. At u = ⅛, half way through the growth, `s(½)` = ½ times `sin(π/2)` = 1.
 * 4. A count of 0 is refused when the wave is prepared.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two-cycle wave's zeros, full-amplitude trough, rise midpoint, and zero-cycle refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares motionClock.prepareWave on a linear clock and checks fixed phases along with an invalid cycle count.
 * @evidence contracts/development/testing.md#independent-expectations At phase 3/8, sin(3π/2) is -1 after the rise. At phase 1/8 the sine is 1 and the rise's midpoint weight is 0.5. The phase endpoints and midpoint have zero excursion.
 */
export function test_motions_compose_motion_wave(): void {
  verify();
}
