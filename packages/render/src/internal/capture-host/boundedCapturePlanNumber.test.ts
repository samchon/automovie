import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundedCapturePlanNumber } from "./boundedCapturePlanNumber";

describe("boundedCapturePlanNumber", (): void => {
  test("returns null for an absent key", (): void => {
    assert.equal(boundedCapturePlanNumber("threshold", null, 0, 100), null);
  });

  test("reads decimals within the closed bounds", (): void => {
    assert.equal(boundedCapturePlanNumber("threshold", "0", 0, 100), 0);
    assert.equal(boundedCapturePlanNumber("threshold", " 100 ", 0, 100), 100);
    assert.equal(boundedCapturePlanNumber("threshold", ".5", 0, 100), 0.5);
    assert.equal(boundedCapturePlanNumber("threshold", "2.5e1", 0, 100), 25);
  });

  test("names the bounds of a refused finite range", (): void => {
    assert.throws(
      (): number | null => boundedCapturePlanNumber("threshold", "101", 0, 100),
      { message: 'Capture threshold "101" is not a number from 0 to 100' },
    );
    assert.throws(
      (): number | null => boundedCapturePlanNumber("threshold", "ten", 0, 100),
      { message: 'Capture threshold "ten" is not a number from 0 to 100' },
    );
  });

  test("names only the minimum of an unbounded range", (): void => {
    assert.throws(
      (): number | null =>
        boundedCapturePlanNumber("margin", "-1", 0, Infinity),
      { message: 'Capture margin "-1" is not a number of at least 0' },
    );
  });
});
