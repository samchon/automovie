import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameRecoveryCurvePoint } from "./sameRecoveryCurvePoint";

describe("sameRecoveryCurvePoint", (): void => {
  test("compares each coordinate exactly", (): void => {
    assert.equal(sameRecoveryCurvePoint([1, 2, 3], [1, 2, 3]), true);
    assert.equal(sameRecoveryCurvePoint([1, 2, 3], [1 + Number.EPSILON, 2, 3]), false);
    assert.equal(sameRecoveryCurvePoint([1, 2, 3], [1, 0, 3]), false);
    assert.equal(sameRecoveryCurvePoint([1, 2, 3], [1, 2, 4]), false);
  });
});
