import assert from "node:assert/strict";
import { describe, test } from "vitest";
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
