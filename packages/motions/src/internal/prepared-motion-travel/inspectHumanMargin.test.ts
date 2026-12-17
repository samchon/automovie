import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectHumanMargin } from "./inspectHumanMargin";

test("equal endpoints and a clear midpoint can conceal two moving surfaces meeting", () => {
  // Two 1 mm oscillations moving in opposition close a 1.5 mm gap.
  const witness = inspectHumanMargin(
    0, 1,
    (t: number): number => 0.0015 - 0.002 * Math.sin(2 * Math.PI * t),
    (a: number, b: number): number => 0.004 * Math.PI * (b - a),
    1e-9,
  );
  assert.ok(witness && !witness.uncertain);
  assert.ok(witness.time > 0 && witness.time < 0.5 && witness.margin < 0);
});

test("a separating gap can cover the motion without reading an interior pose", () => {
  const reads: number[] = [];
  assert.equal(inspectHumanMargin(
    0, 1,
    (t: number): number => {
      reads.push(t);
      return 0.001 + 0.01 * t;
    },
    (a: number, b: number): number => 0.01 * (b - a),
    1e-9,
  ), undefined);
  assert.deepEqual(reads, [0, 1]);
});

test("unavailable bounds and unresolvable motion cannot certify a contact", () => {
  for (const bound of [Infinity, NaN, 1e-10])
    assert.ok(inspectHumanMargin(0, 1, () => 0, () => bound, 1e-9)?.uncertain);
  assert.ok(inspectHumanMargin(0, 1, () => NaN, () => 0, 1e-9)?.uncertain);
});
