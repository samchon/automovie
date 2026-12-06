import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanTrunkPoseFlexionLimit } from "./humanTrunkPoseFlexionLimit";

test("reads the constraint's flexion maximum, and no room without one", () => {
  assert.equal(humanTrunkPoseFlexionLimit({ flexion: { min: -10, max: 40 }, abduction: null, twist: null }), 40);
  assert.equal(humanTrunkPoseFlexionLimit({ flexion: null, abduction: null, twist: null }), 0);
  assert.equal(humanTrunkPoseFlexionLimit(undefined), 0);
});
