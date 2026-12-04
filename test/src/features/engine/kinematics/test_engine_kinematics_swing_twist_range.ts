import { test_engine_kinematics_swing_twist_range as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_swing_twist_range.test";

/**
 * Read physical swing and clinical twist on a fixed, admitted frame.
 *
 * On F=X, A=Y, T=Z, Rx(f) Rz(t) sends the rest direction Z to
 * (0,-sin(f),cos(f)). For |f|<180 its swing is |f| and its twist is t. The
 * declared clinical twist map has sign -1 and neutral 10 degrees, so the
 * expected clinical twist is 10-t. These axis-angle facts give the physical
 * readings independently of the reader. B's direction lies
 * along -Y in the XY plane, so its azimuth from X about Z is -90 degrees; rest
 * has no unique physical azimuth.
 *
 * Scenarios:
 *
 * 1. A prepared frame reads A=Rz(30), B=Rx(20)Rz(-15), restored A and -A. Physical
 *    direction/swing/twist follow those equations. Earlier reading records
 *    remain owned after caller mutation and later numerical reads.
 * 2. Rig twist -170 maps to the clinical half turn, represented at -180.
 *    The neighboring rig twists -169 and -171 land at 179 and -179.
 * 3. Preparing a frame with zero flexion axis refuses that axis, and the
 *    existing reader still answers on its original frame.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers signed quaternion equivalence, output ownership, chart wrapping and axis admission.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a fixed basis, reads A/B/A, mutates a result and compares a sign-flipped rotation. Samples both sides of the half turn and checks the refusal of a separate malformed frame.
 * @evidence contracts/development/testing.md#independent-expectations The explicit cardinal quaternion composition sends rest Z to (0, -sin(f), cos(f)), with swing |f| and clinical twist 10 minus rig twist. Positive flexion points toward -Y at azimuth -90.
 */
export function test_engine_kinematics_swing_twist_range(): void {
  verify();
}
