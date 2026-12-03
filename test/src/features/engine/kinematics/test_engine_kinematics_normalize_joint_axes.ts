import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieJointAxes } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/** Orthogonal axes of lengths 2, 3 and 4. */
const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 2, y: 0, z: 0 },
  abduction: { x: 0, y: 3, z: 0 },
  twist: { x: 0, y: 0, z: 4 },
  twistPlacement: "distal",
  rotationOrder: "flexion-abduction-twist",
};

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
  const expected: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
    twistPlacement: "distal",
    rotationOrder: "flexion-abduction-twist",
  };
  checkBasis("unit axes", BASIS, expected);
  TestValidator.predicate(
    "a zero axis",
    throwsError(
      () =>
        AutoMovieEngineKinematics.normalizeJointAxes(
          { ...BASIS, twist: { x: 0, y: 0, z: 0 } },
          "joint",
        ),
      "joint.twist",
    ),
  );

  // 3. Read twice unchanged.
  const record: IAutoMovieJointAxes = {
    flexion: { ...BASIS.flexion },
    abduction: { ...BASIS.abduction },
    twist: { ...BASIS.twist },
    twistPlacement: "distal",
    rotationOrder: "flexion-abduction-twist",
  };
  checkBasis("first read", record, expected);
  checkBasis("unchanged record", record, expected);

  // 4. Changed in place, read again.
  record.twist.z = -5;
  delete record.twistPlacement;
  delete record.rotationOrder;
  checkBasis("the changed record reads its new values", record, {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: -1 },
  });

  // 5. Broken in place, refused again.
  record.twist = { x: 0, y: 0, z: 0 };
  TestValidator.predicate(
    "the broken record is refused under its new caller's path",
    throwsError(
      () => AutoMovieEngineKinematics.normalizeJointAxes(record, "again"),
      "again.twist",
    ),
  );
}

/** Compare unit directions against literal axes and keep metadata exact. */
function checkBasis(
  label: string,
  input: IAutoMovieJointAxes,
  expected: IAutoMovieJointAxes,
): void {
  const actual: IAutoMovieJointAxes =
    AutoMovieEngineKinematics.normalizeJointAxes(input, "joint");
  TestValidator.predicate(
    label,
    vclose(actual.flexion, expected.flexion, 1e-12) &&
      vclose(actual.abduction, expected.abduction, 1e-12) &&
      vclose(actual.twist, expected.twist, 1e-12) &&
      actual.twistPlacement === expected.twistPlacement &&
      actual.rotationOrder === expected.rotationOrder,
  );
}
