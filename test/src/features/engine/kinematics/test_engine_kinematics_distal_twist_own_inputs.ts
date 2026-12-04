import { test_engine_kinematics_distal_twist_own_inputs as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_distal_twist_own_inputs.test";

/**
 * A distal-twist solve with no continued twist (`reference`), a fit at a key,
 * takes its twist from its own inputs alone: the request, not where the
 * forearm started. The forearm turns about Z within ±90 degrees under a wrist
 * held at identity, and the request is Rz(a) Ry(b). At a forearm twist t the
 * wrist is left Rz(a - t) Ry(b), whose angle 2 acos(cos((a - t) / 2) cos(b /
 * 2)) is least at t = a, so the forearm takes the whole axial share where its
 * range admits it and stops at the nearer end of its range beyond it.
 *
 * Scenarios:
 *
 * 1. a = 30 degrees: the twist is 30 degrees whether the forearm starts at 0,
 *    45 or -70 degrees.
 * 2. a = 120 degrees: the twist is the range's end, 90 degrees, from each of
 *    those starts.
 * 3. Each request solved again after the others, in reverse order, returns the
 *    same twist to the last bit: no solve carries anything to the next.
 *
 * The twist's reading passes through two quaternion products, a swing-twist
 * split and a clinical conversion, so 64 binary64 rounding units in radians
 * bound its error.
 */
export function test_engine_kinematics_distal_twist_own_inputs(): void {
  verify();
}
