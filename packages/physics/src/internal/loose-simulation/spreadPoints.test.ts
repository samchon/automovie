import assert from "node:assert/strict";
import { test } from "vitest";

import { spreadPoints } from "./spreadPoints";

test("Points of a line in one place are set apart in the order of the line, and the others stay", (): void => {
  const rest: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0);
  const out: Float64Array = spreadPoints(rest, false, 0.01);
  assert.deepEqual([0, 3, 6, 9, 12].map((at) => out[at]), [0, 0.005, 0.01, 0.99, 1]);
  const closed: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0);
  const ring: Float64Array = spreadPoints(closed, true, 0.01);
  assert.deepEqual([...ring.subarray(0, 9)], [...closed.subarray(0, 9)]);
  assert.ok(ring[9] > 0 && Math.abs(Math.sqrt(ring[9] ** 2 + ring[10] ** 2) - 0.01) < 1e-12, "the end goes back toward the point before it");
  const even: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0);
  assert.equal(spreadPoints(even, false, 0.01), even, "nothing to do");
  const single: Float64Array = Float64Array.of(2, 2, 2, 2, 2, 2);
  assert.equal(spreadPoints(single, false, 0.01), single, "without any extent");
});
