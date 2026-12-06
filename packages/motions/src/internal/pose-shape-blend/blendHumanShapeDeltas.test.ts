import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { blendHumanShapeDeltas } from "./blendHumanShapeDeltas";

test("adds each delta scaled by the weight", () => {
  assert.deepEqual(blendHumanShapeDeltas([10, 0, -5], 4, -8, 2, 0.5), [12, -4, -4]);
  assert.deepEqual(blendHumanShapeDeltas([10, 0, -5], 4, -8, 2, 0), [10, 0, -5]);
});
