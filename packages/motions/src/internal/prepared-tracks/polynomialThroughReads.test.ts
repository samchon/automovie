import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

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
  assert.equal(coefficients.length, 1);
  assert.ok(nclose(coefficients[0]!, 7, 0));
  assert.notEqual(coefficients, reads);
  assert.ok(Object.is(polynomialThroughReads([-0], 0)[0], 0));
});

test("recovers finite powers even when the index scale alone exceeds binary64 range", (): void => {
  // These dyadic coefficients are exactly representable, even at the
  // exponent limits. Any positive tolerance could hide a missing term.
  function check(actual: readonly number[], expected: readonly number[]): void {
    assert.equal(actual.length, expected.length);
    for (const [power, value] of expected.entries()) {
      assert.ok(nclose(actual[power]!, value, 0), `power ${power}`);
      if (value === 0) assert.ok(Object.is(actual[power], 0));
    }
  }
  // Values 0, a, 4a at the origin, midpoint and end describe 4a(t/span)².
  for (const [a, span, quadratic] of [
    [2 ** -100, 2 ** -519, 2 ** 940],
    [2 ** 100, 2 ** 541, 2 ** -980],
  ] as const)
    check(polynomialThroughReads([0, a, 4 * a], span), [0, 0, quadratic]);
  check(
    polynomialThroughReads([0, Number.MIN_VALUE], Number.MIN_VALUE),
    [0, 1],
  );
  check(
    polynomialThroughReads([0, 0, 0, 0, 0, 0], 2 ** -204),
    [0, 0, 0, 0, 0, 0],
  );
});
