import { test_engine_kinematics_validate_joint_axes_basis as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_validate_joint_axes_basis.test";

/**
 * `validateJointAxesBasis` lists why three joint axes are not a usable basis: a
 * zero length, a non-orthogonal pair, or the proximal placement the
 * flexion-abduction-twist order forbids.
 *
 * Scenarios:
 *
 * 1. Orthogonal axes, whatever their length, give no issue.
 * 2. A zero flexion axis is one issue at `path.flexion`.
 * 3. A twist 45 degrees from the abduction axis is one issue at `path.twist` (dot
 *    = cos 45 > the 1e-6 bound).
 * 4. Proximal twist with the flexion-abduction-twist order is one issue.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers orthogonal unequal-length axes and issue paths for zero, slanted and invalid-order axes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls validateJointAxesBasis directly with a literal basis and three single-change variants, then compares diagnostic paths.
 * @evidence contracts/development/testing.md#independent-expectations Positive cardinal lengths keep their orthogonal directions. A 45-degree tilt has normalized dot cos(45), above the fixed tolerance, and the explicitly proximal placement conflicts with the named rotation order.
 */
export function test_engine_kinematics_validate_joint_axes_basis(): void {
  verify();
}
