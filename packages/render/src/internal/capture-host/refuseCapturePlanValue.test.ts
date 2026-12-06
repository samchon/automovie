import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseCapturePlanValue } from "./refuseCapturePlanValue";

describe("refuseCapturePlanValue", (): void => {
  test("throws naming the key, the text and what is accepted", (): void => {
    assert.throws(
      (): never => refuseCapturePlanValue("rate", "fast", "a positive number"),
      { message: 'Capture rate "fast" is not a positive number' },
    );
  });
});
