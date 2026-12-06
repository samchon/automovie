import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { countRecoveryImageDescriptorComparisons } from "./countRecoveryImageDescriptorComparisons";

describe("countRecoveryImageDescriptorComparisons", (): void => {
  test("requires two targets to compare nearest and second-nearest neighbours", (): void => {
    assert.equal(countRecoveryImageDescriptorComparisons(4, 0), 0);
    assert.equal(countRecoveryImageDescriptorComparisons(4, 1), 0);
    assert.equal(countRecoveryImageDescriptorComparisons(4, 2), 8);
    assert.equal(countRecoveryImageDescriptorComparisons(2, 1), 0);
    assert.equal(countRecoveryImageDescriptorComparisons(1, 2), 2);
  });
});
