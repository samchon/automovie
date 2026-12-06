import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareMotionIntervalLinear } from "./prepareMotionIntervalLinear";

test(
  "clamps the share to the interval and steps at a zero-width interval",
  () => {
    const linear = prepareMotionIntervalLinear(1, 3);
    assert.equal(linear(0), 0);
    assert.ok(nclose(linear(1.5), 0.25, 1e-12));
    assert.equal(linear(4), 1);

    const point = prepareMotionIntervalLinear(2, 2);
    assert.equal(point(1.999), 0);
    assert.equal(point(2), 1);
  },
);

test("reads the same interval progress when seconds are revisited out of order", () => {
  const at: (seconds: number) => number = prepareMotionIntervalLinear(0.5, 1.25);
  assert.deepEqual([1.25, 0.875, 0.5, 0.875].map(at), [1, 0.5, 0, 0.5]);
});
