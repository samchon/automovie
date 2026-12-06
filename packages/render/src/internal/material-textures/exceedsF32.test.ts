import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { exceedsF32 } from "./exceedsF32";

test("admits every magnitude up to the largest finite binary32", () => {
  // 2^128 * (1 - 2^-24) is the largest finite binary32 value.
  const largest: number = 2 ** 128 * (1 - 2 ** -24);
  assert.equal(exceedsF32(largest), false);
  assert.equal(exceedsF32(-largest), false);
  assert.equal(exceedsF32(0), false);
});

test("refuses a magnitude past it, of either sign", () => {
  const past: number = 2 ** 128;
  assert.equal(exceedsF32(past), true);
  assert.equal(exceedsF32(-past), true);
  assert.equal(exceedsF32(Infinity), true);
});
