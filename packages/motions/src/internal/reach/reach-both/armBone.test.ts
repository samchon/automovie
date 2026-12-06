import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { armBone } from "./armBone";

describe("armBone", () => {
  test("holds the bones of the named side's arm and hand", () => {
    assert.equal(armBone("leftUpperArm", "left"), true);
    assert.equal(armBone("leftLowerArm", "left"), true);
    assert.equal(armBone("leftHand", "left"), true);
    assert.equal(armBone("rightHand", "right"), true);
  });

  test("leaves out the other side and the trunk", () => {
    assert.equal(armBone("rightUpperArm", "left"), false);
    assert.equal(armBone("leftHand", "right"), false);
    assert.equal(armBone("spine", "left"), false);
    assert.equal(armBone("leftUpperLeg", "left"), false);
  });
});
