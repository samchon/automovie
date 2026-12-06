import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { filterPolygonTrackBones } from "./filterPolygonTrackBones";
import { HUMANOID_DIGIT_BONES } from "./HUMANOID_DIGIT_BONES";

const ALL_BODY_BONES: readonly AutoMovieHumanoidBone[] = [
  "hips", "spine", "chest", "upperChest",
  "neck", "head", "leftEye", "rightEye", "jaw",
  "leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand",
  "rightShoulder", "rightUpperArm", "rightLowerArm", "rightHand",
  "leftUpperLeg", "leftLowerLeg", "leftFoot",
  "rightUpperLeg", "rightLowerLeg", "rightFoot",
];

const ALL_55_BONES: readonly AutoMovieHumanoidBone[] = [
  ...ALL_BODY_BONES,
  ...HUMANOID_DIGIT_BONES,
];

describe("filterPolygonTrackBones", (): void => {
  test("drops exactly the 32 finger and toe bones below full detail and keeps rate divisor by level", (): void => {
    assert.equal(HUMANOID_DIGIT_BONES.size, 32);
    assert.equal(ALL_55_BONES.length, 55);

    const full = filterPolygonTrackBones(ALL_55_BONES, "full");
    assert.equal(full.bones.length, 55);
    assert.equal(full.rateDivisor, 1);

    const body = filterPolygonTrackBones(ALL_55_BONES, "body");
    assert.equal(body.bones.length, 23);
    assert.equal(body.rateDivisor, 1);
    assert.deepEqual(body.bones, ALL_BODY_BONES);

    const distant = filterPolygonTrackBones(ALL_55_BONES, "distant");
    assert.equal(distant.bones.length, 23);
    assert.equal(distant.rateDivisor, 2);
    assert.deepEqual(distant.bones, ALL_BODY_BONES);
  });
});
