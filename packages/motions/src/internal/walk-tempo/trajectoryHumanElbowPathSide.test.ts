import { assert, test } from "../../../../../test/src/support/unit";

import { trajectoryHumanElbowPathSide } from "./trajectoryHumanElbowPathSide";

test("reads each arm's side", () => {
  assert.equal(trajectoryHumanElbowPathSide("leftArm"), "left");
  assert.equal(trajectoryHumanElbowPathSide("rightArm"), "right");
});
