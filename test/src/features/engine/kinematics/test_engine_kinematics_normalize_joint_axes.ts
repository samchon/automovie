import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieJointAxes } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../internal/throwsError";

/** Orthogonal axes of lengths 2, 3 and 4. */
const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 2, y: 0, z: 0 },
  abduction: { x: 0, y: 3, z: 0 },
  twist: { x: 0, y: 0, z: 4 },
  twistPlacement: "distal",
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
 *    is kept.
 * 2. A zero axis throws, naming its path.
 * 3. The same record read twice gives the same basis record.
 * 4. That record's twist turned in place to 5 along -Z reads the unit -Z twist,
 *    and its placement removed in place drops it from the basis.
 * 5. That record's twist set in place to zero throws, naming the second
 *    caller's path, although the record was admitted before.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers unit normalization with preserved frame metadata, refusal of a zero joint axis, and the remembered basis's reuse and re-reading after an in-place change.
 * @evidence contracts/development/testing.md#behavioral-verification Passes literal scaled cardinal axes and rotation metadata to normalizeJointAxes, calls it again on the same record, then on that record after changing it in place.
 * @evidence contracts/development/testing.md#independent-expectations The three axis directions stay cardinal while their lengths become one. The placement and order are named choices, while a zero axis has no normalized direction. A changed record must read as a fresh literal of its new values would.
 */
export function test_engine_kinematics_normalize_joint_axes(): void {
  TestValidator.equals("unit axes", AutoMovieEngineKinematics.normalizeJointAxes(BASIS, "joint"), {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
    twistPlacement: "distal",
  });
  TestValidator.predicate(
    "a zero axis",
    throwsError(
      () =>
        AutoMovieEngineKinematics.normalizeJointAxes({ ...BASIS, twist: { x: 0, y: 0, z: 0 } }, "joint"),
      "joint.twist",
    ),
  );

  // 3. Read twice unchanged.
  const record: IAutoMovieJointAxes = {
    flexion: { ...BASIS.flexion },
    abduction: { ...BASIS.abduction },
    twist: { ...BASIS.twist },
    twistPlacement: "distal",
  };
  const first: IAutoMovieJointAxes = AutoMovieEngineKinematics.normalizeJointAxes(record, "joint");
  TestValidator.predicate(
    "the unchanged record gives the same basis",
    AutoMovieEngineKinematics.normalizeJointAxes(record, "joint") === first,
  );

  // 4. Changed in place, read again.
  record.twist.z = -5;
  delete record.twistPlacement;
  TestValidator.equals("the changed record reads its new values", AutoMovieEngineKinematics.normalizeJointAxes(record, "joint"), {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: -1 },
  });

  // 5. Broken in place, refused again.
  record.twist = { x: 0, y: 0, z: 0 };
  TestValidator.predicate(
    "the broken record is refused under its new caller's path",
    throwsError(() => AutoMovieEngineKinematics.normalizeJointAxes(record, "again"), "again.twist"),
  );
}
