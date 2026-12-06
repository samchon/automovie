import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clampClosestTrunkHinge } from "./clampClosestTrunkHinge";

describe("clampClosestTrunkHinge", () => {
  test("stays upright when the interval admits it", () => {
    assert.equal(clampClosestTrunkHinge([-5, 10]), 0);
    assert.equal(clampClosestTrunkHinge([0, 0]), 0);
  });

  test("takes the bound nearer upright when the interval excludes it", () => {
    assert.equal(clampClosestTrunkHinge([3, 10]), 3);
    assert.equal(clampClosestTrunkHinge([-10, -2]), -2);
  });
});
