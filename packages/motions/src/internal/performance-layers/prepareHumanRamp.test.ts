import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanRamp } from "./prepareHumanRamp";

test("keys a ramp up over the fade, a hold and a ramp down", () => {
  assert.deepEqual(prepareHumanRamp(1, 5, 0.5).times, [1, 1.5, 4.5, 5]);
});

test("meets in the middle when the fades would overlap", () => {
  assert.deepEqual(prepareHumanRamp(0, 1, 2).times, [0, 0.5, 1]);
});

test("ramps only at the finite ends and holds full weight without a fade", () => {
  assert.deepEqual(prepareHumanRamp(-Infinity, 3, 1).times, [2, 3]);
  assert.deepEqual(prepareHumanRamp(2, Infinity, 1).times, [2, 3]);
  assert.deepEqual(prepareHumanRamp(0, 4, 0).times, [0]);
  assert.deepEqual(prepareHumanRamp(-Infinity, Infinity, 1).times, [0]);
});
