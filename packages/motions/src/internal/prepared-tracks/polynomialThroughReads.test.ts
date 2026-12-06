import assert from "node:assert/strict";
import { test } from "node:test";

import { polynomialThroughReads } from "./polynomialThroughReads";

test("recovers signed coefficients on an eight-second sample interval", () => {
  // Samples of 1 - 2t + 3t² - 4t³ + 5t⁴ at seconds 0, 2, 4, 6 and 8.
  const reads: readonly number[] = Object.freeze([1, 57, 1065, 5713, 18609]);
  const coefficients: number[] = polynomialThroughReads(reads, 8);
  const expected: readonly number[] = [1, -2, 3, -4, 5];
  assert.equal(coefficients.length, expected.length);
  for (const [power, value] of expected.entries())
    assert.ok(Math.abs(coefficients[power]! - value) < 1e-10, `power ${power}`);
  assert.deepEqual(reads, [1, 57, 1065, 5713, 18609]);
});

test("keeps a single held value without dividing by the zero span", () => {
  const reads: readonly number[] = [7];
  const coefficients: number[] = polynomialThroughReads(reads, 0);
  assert.deepEqual(coefficients, [7]);
  assert.notEqual(coefficients, reads);
});
