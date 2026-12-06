import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { partOf } from "./partOf";

test("reads a foot or toe bone as that side's foot", () => {
  assert.equal(partOf("leftFoot"), "leftFoot");
  assert.equal(partOf("rightToes"), "rightFoot");
});

test("reads a hand or finger bone as that side's hand", () => {
  assert.equal(partOf("leftHand"), "leftHand");
  assert.equal(partOf("rightThumbDistal"), "rightHand");
  assert.equal(partOf("leftLittleProximal"), "leftHand");
});

test("bears by no part on another bone", () => {
  assert.equal(partOf("hips"), undefined);
  assert.equal(partOf("leftLowerLeg"), undefined);
  assert.equal(partOf("rightUpperArm"), undefined);
});
