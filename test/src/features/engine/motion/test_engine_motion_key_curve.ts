import { test_engine_motion_key_curve as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_key_curve.test";

/**
 * A key curve passes through its keys, rests on the minimum-jerk quintic
 * between two stops, passes a velocity key at its declared rate, stays flat
 * across equal keys, turns an angle the short way round, and reads the same
 * value at a time in any order.
 *
 * Scenarios:
 *
 * 1. Each key's own time reads its value, and times before the first key and
 *    after the last read the end values.
 * 2. Two stop keys, 0 and 10 at 0 and 2 seconds, read the minimum-jerk quintic:
 *    5 at 1 second and 10 (10 s^3 - 15 s^4 + 6 s^5) at s = 1/4, 1.03515625, at
 *    0.5 seconds; the slope next to either stop is near zero.
 * 3. A stop 0 at 0 seconds, a velocity key 1 at 1 second at 3 per second and a
 *    stop 4 at 2 seconds read the cubic Hermite on each side, `s^3` and `-3 s^3
 *    + 3 s^2 + 3 s + 1`: 0.125 at 0.5 seconds and 2.875 at 1.5 seconds; both
 *    one-sided slopes at the velocity key are 3 per second.
 * 4. Keys 0, 1, 1, 1, 2 at 0..4 seconds, passed through, read exactly 1 between
 *    1 and 3 seconds: the modified Akima tangent is zero where three adjacent
 *    keys share a value.
 * 5. Angular keys 170 and -170 degrees turn through 180, not through 0.
 * 6. The same times read in reverse give the same values.
 * 7. Keys whose times do not increase are refused.
 * 8. Pass keys 0, 0.1 and 1 at 0, 1 and 2 seconds, whose modified Akima
 *    tangents -0.225 and 0.375 would dip the first segment below 0, are limited
 *    by Fritsch and Carlson to 0 and 0.3 (alpha 0, beta 3.75 scaled onto
 *    alpha^2 + beta^2 = 9): 0.0125 at 0.5 seconds, and no read decreases.
 * 9. A stop 0 at 0 seconds and a velocity key 1 at 1 second at 4 per second,
 *    `2 s^3 - s^2`, which dips to -1/27, is refused with the certainly
 *    monotone rates 0 to 3.
 * 10. A velocity key 1 at 1 second arriving at 3 and leaving at 1 per second,
 *    between stops 0 and 2 at 0 and 2 seconds, reads `-s^3 + s^2 + s + 1`
 *    after it, 1.625 at 1.5 seconds, and its rate is 3 just before and 1 at it.
 * 11. Two stops 0 and 1 at 0 and 1 seconds have the quintic's peak rate, 1.875
 *    per second, at 0.5 seconds, and rate 0 outside the keys.
 * 12. Vector stops (0, 0, 0) at 0 and (1, 2, 3) at 1 second move along the line
 *    between them on the quintic: at 0.25 seconds its share 0.103515625 gives
 *    (0.103515625, 0.20703125, 0.310546875).
 * 13. Rotation stops at identity and 90 degrees about Y, 0 and 1 second, turn
 *    on the shortest arc on the quintic: at 0.5 seconds 45 degrees, (0,
 *    sin 22.5°, 0, cos 22.5°).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the original interpolation, rotation and refusal scenarios.
 * @evidence contracts/development/testing.md#behavioral-verification Calls all three public curve preparation methods and samples their readers.
 * @evidence contracts/development/testing.md#independent-expectations Closed Hermite and minimum-jerk values and a shortest-arc midpoint distinguish the authored interpolation laws.
 */
export function test_engine_motion_key_curve(): void {
  verify();
}
