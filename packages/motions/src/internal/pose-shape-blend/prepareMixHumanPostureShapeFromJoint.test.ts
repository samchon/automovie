import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareMixHumanPostureShapeFromJoint } from "./prepareMixHumanPostureShapeFromJoint";

test("mixes each of the three angles by the weight", () => {
  assert.deepEqual(prepareMixHumanPostureShapeFromJoint([0, 10, -20], [40, 30, 20], 0.25), [10, 15, -10]);
  assert.deepEqual(prepareMixHumanPostureShapeFromJoint([0, 10, -20], [40, 30, 20], 0), [0, 10, -20]);
  assert.deepEqual(prepareMixHumanPostureShapeFromJoint([0, 10, -20], [40, 30, 20], 1), [40, 30, 20]);
});
