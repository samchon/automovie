import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFrameLimbPlaceJoints } from "./humanFrameLimbPlaceJoints";

describe("humanFrameLimbPlaceJoints", () => {
  test("abducts an arm at the shoulder and flexes it at the elbow, on the named side only", () => {
    assert.deepEqual(humanFrameLimbPlaceJoints("left", "arm", 12, 30), {
      leftUpperArm: [0, 12, 0],
      leftLowerArm: [30, 0, 0],
      leftHand: [0, 0, 0],
    });
    assert.deepEqual(humanFrameLimbPlaceJoints("right", "arm", 12, 30), {
      rightUpperArm: [0, 12, 0],
      rightLowerArm: [30, 0, 0],
      rightHand: [0, 0, 0],
    });
  });

  test("keeps a leg's hip neutral whatever the abduction, flexing only the knee", () => {
    assert.deepEqual(humanFrameLimbPlaceJoints("left", "leg", 12, 30), {
      leftUpperLeg: [0, 0, 0],
      leftLowerLeg: [30, 0, 0],
      leftFoot: [0, 0, 0],
    });
    assert.deepEqual(humanFrameLimbPlaceJoints("right", "leg", -5, 0), {
      rightUpperLeg: [0, 0, 0],
      rightLowerLeg: [0, 0, 0],
      rightFoot: [0, 0, 0],
    });
  });
});
