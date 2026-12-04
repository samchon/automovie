import { test_engine_motion_key_curve_rotation_pass as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_key_curve_rotation_pass.test";

/**
 * Checks the analytic rate and closed speed bound of a two-key pass rotation.
 *
 * Scenarios:
 *
 * 1. A nonidentity start gives the parent-frame smoothstep rate and midpoint peak.
 * 2. Short chords, half-turns and negated endpoints preserve their selected axes.
 * 3. An antipodal quaternion encodes a stationary orientation.
 * 4. Exact clock spacing recovers a finite tiny turn and detects an overflowing rate.
 * 5. A negative represented dot hidden by rounding leaves the pose readable.
 * 6. A general cubic with unrepresentable weights still refuses preparation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the chart, sign, clock and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads standalone poses, one-sided rates, peaks and speed bounds through public preparation.
 * @evidence contracts/development/testing.md#independent-expectations Uses a parent-axis smoothstep, analytic peak and a dyadic dot whose exact sum is negative.
 */
export function test_engine_motion_key_curve_rotation_pass(): void {
  verify();
}
