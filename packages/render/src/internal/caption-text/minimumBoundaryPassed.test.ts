import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { minimumBoundaryPassed } from "./minimumBoundaryPassed";

describe("minimumBoundaryPassed", (): void => {
  test("admits the boundary value only when inclusive", (): void => {
    assert.equal(minimumBoundaryPassed(2, { value: 2, inclusive: true }), true);
    assert.equal(minimumBoundaryPassed(2, { value: 2, inclusive: false }), false);
  });

  test("admits values over and refuses values under the boundary", (): void => {
    assert.equal(minimumBoundaryPassed(3, { value: 2, inclusive: false }), true);
    assert.equal(minimumBoundaryPassed(1, { value: 2, inclusive: true }), false);
  });
});
