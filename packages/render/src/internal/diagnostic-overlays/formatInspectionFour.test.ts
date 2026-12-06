import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formatInspectionFour } from "./formatInspectionFour";

describe("formatInspectionFour", (): void => {
  test("keeps four significant digits", (): void => {
    assert.equal(formatInspectionFour(0.123456), "0.1235");
    assert.equal(formatInspectionFour(1234.5678), "1235");
  });

  test("drops trailing zeros and leaves a short value unchanged", (): void => {
    assert.equal(formatInspectionFour(0.5), "0.5");
    assert.equal(formatInspectionFour(2), "2");
  });
});
