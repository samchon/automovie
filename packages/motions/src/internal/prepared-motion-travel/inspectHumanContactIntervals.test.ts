import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectHumanContactIntervals } from "./inspectHumanContactIntervals";

test("finds both a short landing and a brief loss of support inside one film step", (): void => {
  // A point descending then ascending at 1 m/s. Both threshold crossings
  // fall between the first two samples of a 12 Hz scan.
  const start: number = 3 / 128;
  const end: number = 5 / 128;
  const width: number = 1 / 65536;
  for (const direction of [1, -1]) {
    const result = inspectHumanContactIntervals(
      0, 1 / 8,
      (t) => direction * (Math.abs(t - 1 / 32) - 1 / 128),
      (a, b) => b - a,
      width,
    );
    assert.equal(result.uncertain, undefined);
    assert.deepEqual(result.intervals, direction === 1
      ? [{ start, end }]
      : [{ start: 0, end: start }, { start: end, end: 1 / 8 }]);
  }
});

test("distinguishes an unknown motion bound from a stationary contact", (): void => {
  for (const variation of [NaN, Infinity, -1]) {
    const result = inspectHumanContactIntervals(0, 1, () => 0, () => variation, 1e-6);
    assert.deepEqual(result.uncertain, { start: 0, end: 1 });
  }
  const hold = inspectHumanContactIntervals(0, 1, () => 0, () => 0, 1e-6);
  assert.deepEqual(hold, { intervals: [{ start: 0, end: 1 }] });
});
