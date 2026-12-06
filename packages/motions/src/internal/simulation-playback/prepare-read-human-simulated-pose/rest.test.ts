import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { rest } from "./rest";

test("reads an axis's neutral angle, and zero where the rest frame states none", () => {
  // The upper arms hang 90 degrees of abduction from the rig's T pose.
  assert.equal(rest("leftUpperArm", "abduction"), 90);
  assert.equal(rest("rightUpperArm", "abduction"), 90);
  assert.equal(rest("leftUpperArm", "flexion"), 0);
  assert.equal(rest("leftShoulder", "flexion"), 0);
  assert.equal(rest("hips", "flexion"), 0);
});
