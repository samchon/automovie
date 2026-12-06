import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { originOf } from "./originOf";

test("roots each support part at its bone: toes for feet, shanks for knees, hips for the trunk", () => {
  for (const [part, bone] of [
    ["leftFoot", "leftToes"],
    ["rightFoot", "rightToes"],
    ["leftHand", "leftHand"],
    ["rightHand", "rightHand"],
    ["leftKnee", "leftLowerLeg"],
    ["rightKnee", "rightLowerLeg"],
    ["back", "hips"],
    ["front", "hips"],
    ["seat", "hips"],
  ] as const)
    assert.equal(originOf(part), bone, part);
});
