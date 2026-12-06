import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureRecoveryConicDistance } from "./measureRecoveryConicDistance";

describe("measureRecoveryConicDistance", (): void => {
  test("measures the Euclidean millimetre distance", (): void => {
    // A 3-4-5 triangle.
    assert.equal(measureRecoveryConicDistance([2, -3], [-1, 1]), 5);
    assert.equal(measureRecoveryConicDistance([-1, 1], [2, -3]), 5);
    assert.equal(measureRecoveryConicDistance([7, 7], [7, 7]), 0);
  });
});
