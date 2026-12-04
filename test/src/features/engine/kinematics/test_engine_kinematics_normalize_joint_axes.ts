import { test_engine_kinematics_normalize_joint_axes as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_normalize_joint_axes.test";

/**
 * `normalizeJointAxes` scales each axis to unit length and keeps the optional
 * placement and order, refusing a basis `validateJointAxesBasis` rejects; a
 * record read again unchanged gives the same basis, and one changed in place
 * is read again.
 *
 * Scenarios:
 *
 * 1. Axes of length 2, 3, 4 along X, Y, Z become the unit axes, and the placement
 *    and rotation order are kept.
 * 2. A zero axis throws, naming its path.
 * 3. The same record read twice gives the same unit directions and metadata.
 * 4. Turning that record's twist in place to 5 along -Z yields unit -Z.
 *    Removing its metadata leaves the corresponding fields absent.
 * 5. That record's twist set in place to zero throws, naming the second
 *    caller's path, although the record was admitted before.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers unit normalization with preserved frame metadata, refusal of a zero joint axis, and the remembered basis's reuse and re-reading after an in-place change.
 * @evidence contracts/development/testing.md#behavioral-verification Passes literal scaled cardinal axes and rotation metadata to normalizeJointAxes, calls it again on the same record, then on that record after changing it in place.
 * @evidence contracts/development/testing.md#independent-expectations The three axis directions stay cardinal while their lengths become one. The placement and order are named choices, while a zero axis has no normalized direction. A changed record must read as a fresh literal of its new values would.
 */
export function test_engine_kinematics_normalize_joint_axes(): void {
  verify();
}
