import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanReachEndBone } from "./readHumanReachEndBone";

describe("readHumanReachEndBone", () => {
  test("ends an arm at its hand and a leg at its foot, on the named side", () => {
    assert.equal(readHumanReachEndBone(true, true), "leftHand");
    assert.equal(readHumanReachEndBone(true, false), "rightHand");
    assert.equal(readHumanReachEndBone(false, true), "leftFoot");
    assert.equal(readHumanReachEndBone(false, false), "rightFoot");
  });
});
