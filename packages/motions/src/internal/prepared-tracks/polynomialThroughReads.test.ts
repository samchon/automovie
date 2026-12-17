import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { polynomialThroughReads } from "./polynomialThroughReads";

test("recovers signed coefficients on an eight-second sample interval", (): void => {
  // Samples of 1 - 2t + 3t² - 4t³ + 5t⁴ at seconds 0, 2, 4, 6 and 8.
  const reads: readonly number[] = Object.freeze([1, 57, 1065, 5713, 18609]);
  const coefficients: number[] = polynomialThroughReads(reads, 8);
  const expected: readonly number[] = [1, -2, 3, -4, 5];
  assert.equal(coefficients.length, expected.length);
  for (const [power, value] of expected.entries())
    assert.ok(Math.abs(coefficients[power]! - value) < 1e-10, `power ${power}`);
  for (const [i, sample] of [1, 57, 1065, 5713, 18609].entries())
    assert.ok(nclose(reads[i]!, sample, 0));
});

test("keeps a single held value without dividing by the zero span", (): void => {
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

test("interleaved degrees preserve each independent component across the prepared limit", (): void => {
  // The monic polynomial with roots 0 through n - 1 takes the value n!
  // at n. Multiplying its linear factors gives these integer coefficients.
  const sixth: readonly number[] = [0, -120, 274, -225, 85, -15, 1];
  const seventh: readonly number[] = [0, 720, -1764, 1624, -735, 175, -21, 1];
  const samples: number[] = [-0, 0, 0, 0, 0, 0, 720];
  let accesses: number = 0;
  let last: number = 720;
  Object.defineProperty(samples, 6, {
    get(): number { ++accesses; return last; },
  });
  const first: number[] = polynomialThroughReads(samples, 6);
  last = -720;
  const extra: number[] = polynomialThroughReads([0, 0, 0, 0, 0, 0, 0, 5040], 7);
  const changed: number[] = polynomialThroughReads(samples, 12);
  // Doubling the span divides the coefficient of t^k by exactly 2^k.
  // With seven factors the nonzero terms of each coefficient have like
  // signs. Four rounded operations per factor bound their relative error.
  for (const [i, value] of sixth.entries()) {
    const tolerance: number = 28 * Number.EPSILON * Math.abs(value);
    assert.ok(nclose(first[i]!, value, tolerance));
    assert.ok(nclose(changed[i]!, -value / 2 ** i, tolerance / 2 ** i));
  }
  for (const [i, value] of seventh.entries())
    assert.ok(nclose(extra[i]!, value, 28 * Number.EPSILON * Math.abs(value)));
  assert.ok(Object.is(first[0], 0) && Object.is(changed[0], 0));
  assert.equal(accesses, 2);
});


test("the shared Newton basis survives higher degree and caller mutations", (): void => {
  // Linear data at integer seconds gives only exact forward differences.
  // Require exact coefficients, including the sign of every zero term.
  for (const degree of [6, 9, 6]) {
    const values: number[] = Array.from({ length: degree + 1 },
      (_: unknown, i: number): number => i === 0 ? -0 : -i);
    const result: number[] = polynomialThroughReads(values, degree);
    assert.equal(result.length, degree + 1);
    for (const [power, coefficient] of result.entries())
      assert.equal(coefficient, power === 1 ? -1 : 0);
    result.fill(13);
  }
});
