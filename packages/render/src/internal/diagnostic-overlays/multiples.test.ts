import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multiples } from "./multiples";

test("lists every multiple of the step inside the range, ends included", () => {
  assert.deepEqual(multiples(-1, 1, 0.5), [-1, -0.5, 0, 0.5, 1]);
  assert.deepEqual(multiples(0.2, 2.9, 1), [1, 2]);
  assert.deepEqual(multiples(0.3, 0.4, 1), []);
});

test("keeps an end that rounding puts a hair outside, and writes zero as plus zero", () => {
  // 0.3 / 0.1 is 2.9999999999999996 in binary, yet 0.3 is a multiple of 0.1.
  assert.equal(multiples(0, 0.3, 0.1).length, 4);
  const values: number[] = multiples(-0.2, 0.2, 0.1);
  assert.equal(Object.is(values[2], 0), true);
});
