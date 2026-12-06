import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { crossRecoveryConicDirections } from "./crossRecoveryConicDirections";

describe("crossRecoveryConicDirections", (): void => {
  test("preserves determinant orientation", (): void => {
    assert.equal(crossRecoveryConicDirections([1, 2], [-3, 4]), 10);
    assert.equal(crossRecoveryConicDirections([-3, 4], [1, 2]), -10);
    assert.equal(crossRecoveryConicDirections([2, 4], [1, 2]), 0);
  });
});
