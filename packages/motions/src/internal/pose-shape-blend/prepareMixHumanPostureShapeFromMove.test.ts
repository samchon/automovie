import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareMixHumanPostureShapeFromMove } from "./prepareMixHumanPostureShapeFromMove";

test("moves from the first point toward the second by the weight", () => {
  assert.deepEqual(
    prepareMixHumanPostureShapeFromMove({ x: 0, y: 1, z: -2 }, { x: 4, y: 3, z: 2 }, 0.5),
    { x: 2, y: 2, z: 0 },
  );
  assert.deepEqual(
    prepareMixHumanPostureShapeFromMove({ x: 0, y: 1, z: -2 }, { x: 4, y: 3, z: 2 }, 0),
    { x: 0, y: 1, z: -2 },
  );
});
