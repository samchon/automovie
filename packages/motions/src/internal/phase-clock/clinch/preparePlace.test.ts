import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClinch,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { motionHumanBody } from "../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { resolvedBones } from "../../../../../../tooling/test-runner/src/support/motions/resolvedBones";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePlace } from "./preparePlace";

const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");

// The partner's shoulders lie along +x (left shoulder at x = 0.2), the
// region's bone stands between them; every bone keeps the identity rotation.
const bones: IAutoMovieResolvedBones = resolvedBones([
  ["leftUpperArm", { x: 0.2, y: 1.4, z: 0 }],
  ["rightUpperArm", { x: -0.2, y: 1.4, z: 0 }],
  ["neck", { x: 0, y: 1.5, z: 0 }],
  ["head", { x: 0, y: 1.6, z: 0 }],
  ["chest", { x: 0, y: 1.3, z: 0 }],
  ["upperChest", { x: 0, y: 1.35, z: 0 }],
]);

test("moves the region's place across by its share of the half shoulder width toward the partner's left", () => {
  const centre: IAutoMovieMotionHumanClinch.IPlaceResult = preparePlace(
    body,
    "nape",
    0,
  )(bones);
  for (const across of [0.35, -0.35, 1]) {
    const moved: IAutoMovieMotionHumanClinch.IPlaceResult = preparePlace(
      body,
      "nape",
      across,
    )(bones);
    const shift = AutoMovieEngineVector3.subtract(moved.point, centre.point);
    const expected: number = across * body.measure.shoulderHalfWidth;
    assert.ok(Math.abs(shift.x - expected) < 1e-12, `x at ${across}`);
    assert.ok(Math.abs(shift.y) < 1e-12, `y at ${across}`);
    assert.ok(Math.abs(shift.z) < 1e-12, `z at ${across}`);
    assert.deepEqual(moved.normal, centre.normal);
  }
});

test("follows the partner's shoulder line, not a world axis", () => {
  // Turn the shoulder line to +z: the same share now moves the place along z.
  const turned: IAutoMovieResolvedBones = resolvedBones([
    ["leftUpperArm", { x: 0, y: 1.4, z: 0.2 }],
    ["rightUpperArm", { x: 0, y: 1.4, z: -0.2 }],
    ["neck", { x: 0, y: 1.5, z: 0 }],
    ["head", { x: 0, y: 1.6, z: 0 }],
    ["chest", { x: 0, y: 1.3, z: 0 }],
    ["upperChest", { x: 0, y: 1.35, z: 0 }],
  ]);
  const centre = preparePlace(body, "nape", 0)(turned);
  const moved = preparePlace(body, "nape", 0.5)(turned);
  const shift = AutoMovieEngineVector3.subtract(moved.point, centre.point);
  assert.ok(Math.abs(shift.x) < 1e-12);
  assert.ok(
    Math.abs(shift.z - 0.5 * body.measure.shoulderHalfWidth) < 1e-12,
  );
});
