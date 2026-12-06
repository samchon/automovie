import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isSameHumanQuadraticEquilibration } from "./isSameHumanQuadraticEquilibration";

describe("isSameHumanQuadraticEquilibration", () => {
  test("keeps a buffer equal entry by entry", () => {
    assert.equal(
      isSameHumanQuadraticEquilibration(Float64Array.of(1, 2.5), Float64Array.of(1, 2.5)),
      true,
    );
  });

  test("refuses a missing or differently sized admitted buffer", () => {
    assert.equal(isSameHumanQuadraticEquilibration(Float64Array.of(1)), false);
    assert.equal(
      isSameHumanQuadraticEquilibration(Float64Array.of(1), Float64Array.of(1, 1)),
      false,
    );
  });

  test("tells signed zeros apart and matches NaN with itself, as Object.is", () => {
    assert.equal(
      isSameHumanQuadraticEquilibration(Float64Array.of(0), Float64Array.of(-0)),
      false,
    );
    assert.equal(
      isSameHumanQuadraticEquilibration(Float64Array.of(NaN), Float64Array.of(NaN)),
      true,
    );
  });
});
