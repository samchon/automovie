import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isNonzeroInfluence } from "./isNonzeroInfluence";

describe("isNonzeroInfluence", (): void => {
  test("treats every influence but zero as live, negative zero included as zero", (): void => {
    assert.deepEqual([0, -0, 1e-30, -0.5, 1].map(isNonzeroInfluence), [false, false, true, true, true]);
  });
});
