import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { walkCuts } from "../locomotion/walkCuts";
import { stepCuts } from "./stepCuts";

test("cuts a step where a walk cuts", () => {
  assert.equal(stepCuts(), walkCuts);
});
