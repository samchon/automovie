import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clampExpressionWeight } from "./clampExpressionWeight";

describe("clampExpressionWeight", (): void => {
  test("keeps a weight inside the unit interval unchanged", (): void => {
    assert.equal(clampExpressionWeight(0), 0);
    assert.equal(clampExpressionWeight(0.25), 0.25);
    assert.equal(clampExpressionWeight(1), 1);
  });

  test("clamps a weight outside the unit interval to its nearer end", (): void => {
    assert.equal(clampExpressionWeight(-0.5), 0);
    assert.equal(clampExpressionWeight(1.5), 1);
  });
});
