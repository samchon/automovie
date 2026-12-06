import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requiredRecoveryCameraTrials } from "./requiredRecoveryCameraTrials";

describe("requiredRecoveryCameraTrials", (): void => {
  test("counts the draws needed for a unique all-inlier sample", (): void => {
    // One of the six two-element subsets succeeds. Three trials are below
    // half confidence, while four trials have failure probability (5/6)^4.
    assert.equal(requiredRecoveryCameraTrials(4, 2, 2, 0.5), 4);
    assert.equal(requiredRecoveryCameraTrials(4, 4, 2, 0.99), 1);
    assert.equal(requiredRecoveryCameraTrials(4, 1, 2, 0.5), Infinity);
  });

  test("bounds sampling from the finite population", (): void => {
    // Ten in five pairs give the all-inlier probability (5/10)(4/9) = 2/9.
    assert.equal(requiredRecoveryCameraTrials(10, 5, 2, 0.99), Math.ceil(Math.log(0.01) / Math.log(7 / 9)));
    assert.equal(requiredRecoveryCameraTrials(8, 8, 3, 0.99), 1);
    assert.equal(requiredRecoveryCameraTrials(10, 1, 2, 0.99), Infinity);
  });

  test("refuses more inliers than the population and certain confidence", (): void => {
    assert.throws(() => requiredRecoveryCameraTrials(4, 5, 2, 0.5), /counts and confidence/u);
    assert.throws(() => requiredRecoveryCameraTrials(4, 2, 2, 1), /counts and confidence/u);
  });
});
