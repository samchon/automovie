import { test_engine_motion_key_curve_rotation as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_key_curve_rotation.test";

/**
 * Checks stop rotation rates and preserves value-only spherical pass branches.
 *
 * Scenarios:
 *
 * 1. SLERP, the normalized chord and the half-turn axis give parent-frame stop rates.
 * 2. A pass/stop join gives the supported rate on each side and matches batch playback.
 * 3. A genuine log-chart jump stays readable and has no continuous speed bound.
 * 4. Unevaluable stop rates retain the value and exact zero endpoint rates.
 * 5. Identical signed controls prove a constant pass span on a nonuniform clock.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stop, chart-cut and numeric-domain conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares and samples public standalone and mixed rotation channels.
 * @evidence contracts/development/testing.md#independent-expectations Signed arcs give the parent-frame rates. The principal-log change gives a 22.5-degree jump, and identical signed controls make every log offset zero.
 */
export function test_engine_motion_key_curve_rotation(): void {
  verify();
}
