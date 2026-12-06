import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareMixHumanPostureShapeFromLerp } from "./prepareMixHumanPostureShapeFromLerp";

test("reads the first value at no weight and the second at full weight", () => {
  assert.equal(prepareMixHumanPostureShapeFromLerp(2, 6, 0), 2);
  assert.equal(prepareMixHumanPostureShapeFromLerp(2, 6, 1), 6);
});

test("reads between them by the weight", () => {
  assert.equal(prepareMixHumanPostureShapeFromLerp(2, 6, 0.25), 3);
  assert.equal(prepareMixHumanPostureShapeFromLerp(6, 2, 0.25), 5);
});
