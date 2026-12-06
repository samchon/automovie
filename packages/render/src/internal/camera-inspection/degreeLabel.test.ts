import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { degreeLabel } from "./degreeLabel";

describe("degreeLabel", (): void => {
  test("pads a non-negative angle to three digits after rounding", (): void => {
    assert.equal(degreeLabel(0), "000");
    assert.equal(degreeLabel(7.4), "007");
    assert.equal(degreeLabel(45.6), "046");
    assert.equal(degreeLabel(180), "180");
  });

  test("marks a negative angle with a leading n", (): void => {
    assert.equal(degreeLabel(-90), "n090");
    assert.equal(degreeLabel(-7.4), "n007");
  });
});
