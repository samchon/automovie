import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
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
