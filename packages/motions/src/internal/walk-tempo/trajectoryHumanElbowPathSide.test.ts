import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { trajectoryHumanElbowPathSide } from "./trajectoryHumanElbowPathSide";

test("reads each arm's side", () => {
  assert.equal(trajectoryHumanElbowPathSide("leftArm"), "left");
  assert.equal(trajectoryHumanElbowPathSide("rightArm"), "right");
});
