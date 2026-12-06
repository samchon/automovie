import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { WALK_YIELDS } from "../locomotion/WALK_YIELDS";
import { stepYields } from "./stepYields";

test("yields a step's parts as a walk yields them", () => {
  assert.equal(stepYields(), WALK_YIELDS);
});
