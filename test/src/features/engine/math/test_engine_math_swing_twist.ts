import { test_engine_math_swing_twist as verify } from "../../../../../packages/engine/src/math/test_engine_math_swing_twist.test";

/**
 * `swingTwist` splits a rotation into a swing and a twist about an axis.
 *
 * Scenarios:
 *
 * 1. A quarter turn about y with twist axis y is all twist: the swing is the
 *    identity.
 * 2. A half turn about x with twist axis y has no defined twist: `twist` is null
 *    and the result keeps the whole rotation as swing with an identity twist.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers a pure twist and the undefined twist of a perpendicular half turn.
 * @evidence contracts/development/testing.md#behavioral-verification Calls decomposeSwingTwist and swingTwistComponent with explicit rotations and a Y twist axis.
 * @evidence contracts/development/testing.md#independent-expectations Rotation around Y leaves no swing. A half turn about X has zero projection and zero scalar in the Y twist quaternion, so the split keeps the original swing and uses an identity fallback.
 */
export function test_engine_math_swing_twist(): void {
  verify();
}
