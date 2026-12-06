import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isDisplayBlendWeight } from "./isDisplayBlendWeight";

describe("isDisplayBlendWeight", (): void => {
  test("admits every weight from 0 to 1, both ends included", (): void => {
    for (const weight of [0, 0.25, 1]) assert.equal(isDisplayBlendWeight(weight), true);
  });

  test("refuses weights outside 0 to 1 and NaN", (): void => {
    for (const weight of [-Number.EPSILON, 1 + Number.EPSILON, Number.NaN, Infinity])
      assert.equal(isDisplayBlendWeight(weight), false, String(weight));
  });
});
