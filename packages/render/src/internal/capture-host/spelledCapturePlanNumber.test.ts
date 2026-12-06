import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { spelledCapturePlanNumber } from "./spelledCapturePlanNumber";

describe("spelledCapturePlanNumber", (): void => {
  test("reads the trimmed text the grammar admits", (): void => {
    assert.equal(spelledCapturePlanNumber(" 12 ", /^\d+$/u), 12);
    assert.equal(spelledCapturePlanNumber("1e2", /^\d+e\d+$/u), 100);
  });

  test("returns null for text outside the grammar", (): void => {
    assert.equal(spelledCapturePlanNumber("0x10", /^\d+$/u), null);
    assert.equal(spelledCapturePlanNumber("", /^\d+$/u), null);
  });
});
