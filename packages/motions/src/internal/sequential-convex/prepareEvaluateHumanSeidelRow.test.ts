import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEvaluateHumanSeidelRow } from "./prepareEvaluateHumanSeidelRow";

describe("prepareEvaluateHumanSeidelRow", () => {
  test("evaluates c + a x0 + b x1", () => {
    assert.equal(prepareEvaluateHumanSeidelRow([2, -3, 1])([4, 5]), 1 + 8 - 15);
  });

  test("counts a zero coefficient of an infinite variable as zero (toppra seidel value)", () => {
    assert.equal(prepareEvaluateHumanSeidelRow([0, 1, 2])([Infinity, 3]), 5);
    assert.equal(prepareEvaluateHumanSeidelRow([1, 0, 2])([3, -Infinity]), 5);
  });
});
