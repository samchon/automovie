import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { wholeCapturePlanNumber } from "./wholeCapturePlanNumber";

describe("wholeCapturePlanNumber", (): void => {
  test("returns null for an absent key", (): void => {
    assert.equal(wholeCapturePlanNumber("window", null, 0), null);
  });

  test("reads signed whole numbers at or above the minimum", (): void => {
    assert.equal(wholeCapturePlanNumber("window", "0", 0), 0);
    assert.equal(wholeCapturePlanNumber("window", " +3 ", 0), 3);
    assert.equal(wholeCapturePlanNumber("longest", "1568", 1), 1568);
  });

  test("refuses fractions, words and values under the minimum", (): void => {
    for (const text of ["1.5", "three", "0"])
      assert.throws(
        (): number | null => wholeCapturePlanNumber("longest", text, 1),
        { message: `Capture longest "${text}" is not a whole number of at least 1` },
      );
  });
});
