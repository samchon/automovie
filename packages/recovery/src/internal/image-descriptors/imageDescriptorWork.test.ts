import { assert, describe, test } from "../../../../../test/src/support/unit";
import { countRecoveryImageDescriptorComparisons } from "./countRecoveryImageDescriptorComparisons";
import { filterRecoveryImageGaussian } from "./filterRecoveryImageGaussian";

describe("image descriptor preparation", (): void => {
  test("requires two targets to compare nearest and second-nearest neighbours", (): void => {
    assert.equal(countRecoveryImageDescriptorComparisons(4, 0), 0);
    assert.equal(countRecoveryImageDescriptorComparisons(4, 1), 0);
    assert.equal(countRecoveryImageDescriptorComparisons(4, 2), 8);
    assert.equal(countRecoveryImageDescriptorComparisons(2, 1), 0);
    assert.equal(countRecoveryImageDescriptorComparisons(1, 2), 2);
  });

  test("reflects the border for one-pixel Gaussian neighbours and differentiates on the chosen axis", (): void => {
    // Radius is one at sigma=1/4. The two neighbours weigh exp(-8).
    const expected: number = Math.exp(-8) / (1 + 2 * Math.exp(-8));
    const impulse: Float64Array = Float64Array.of(1, 0, 0);
    const blurred: Float64Array = filterRecoveryImageGaussian(impulse, 3, 1, 0.25);
    assert.ok(blurred.every((value, i) => Math.abs(value - [1 - expected, expected, 0][i]!) <= 1e-14));
    const derivX: Float64Array = filterRecoveryImageGaussian(impulse, 3, 1, 0.25, "x");
    assert.ok(derivX.every((value, i) => Math.abs(value - [-16 * expected, -16 * expected, 0][i]!) <= 1e-14));
    assert.deepEqual(filterRecoveryImageGaussian(impulse, 3, 1, 0.25, "y"), new Float64Array(3));
  });
});
