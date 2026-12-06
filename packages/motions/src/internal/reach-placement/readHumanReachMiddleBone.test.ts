import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanReachMiddleBone } from "./readHumanReachMiddleBone";

describe("readHumanReachMiddleBone", () => {
  test("bends an arm at its forearm and a leg at its shin, on the named side", () => {
    assert.equal(readHumanReachMiddleBone(true, true), "leftLowerArm");
    assert.equal(readHumanReachMiddleBone(true, false), "rightLowerArm");
    assert.equal(readHumanReachMiddleBone(false, true), "leftLowerLeg");
    assert.equal(readHumanReachMiddleBone(false, false), "rightLowerLeg");
  });
});
