import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validDeliveryRatio } from "./validDeliveryRatio";

describe("validDeliveryRatio", (): void => {
  test("admits a ratio of two positive terms", (): void => {
    assert.equal(validDeliveryRatio([30_000, 1001]), true);
  });

  test("refuses a zero or negative term", (): void => {
    assert.equal(validDeliveryRatio([0, 1]), false);
    assert.equal(validDeliveryRatio([1, 0]), false);
    assert.equal(validDeliveryRatio([-1, 2]), false);
  });
});
