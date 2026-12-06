import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { parseCapturePlanRequestSeconds } from "./parseCapturePlanRequestSeconds";

describe("parseCapturePlanRequestSeconds", (): void => {
  test("reads comma-separated seconds of zero or more in order", (): void => {
    assert.deepEqual(
      parseCapturePlanRequestSeconds("at", "0, 1.5,.25", true),
      [0, 1.5, 0.25],
    );
  });

  test("allows no seconds unless required", (): void => {
    assert.deepEqual(parseCapturePlanRequestSeconds("events", " , ", false), []);
    assert.throws(
      (): number[] => parseCapturePlanRequestSeconds("at", " , ", true),
      { message: 'Capture at " , " is not one or more seconds separated by commas' },
    );
  });

  test("refuses a negative or unreadable second", (): void => {
    for (const text of ["1,-1", "1,soon"])
      assert.throws(
        (): number[] => parseCapturePlanRequestSeconds("events", text, false),
        {
          message: `Capture events "${text}" is not seconds of zero or more separated by commas`,
        },
      );
  });
});
