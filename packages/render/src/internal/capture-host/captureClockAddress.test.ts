import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureClockAddress } from "./captureClockAddress";

describe("captureClockAddress", (): void => {
  test("addresses a row by its second and clock kind", (): void => {
    assert.equal(
      captureClockAddress({ time: { seconds: 0.5, frame: 15 } }, "time"),
      captureClockAddress({ time: { seconds: 0.5, frame: 12 } }, "time"),
    );
    assert.notEqual(
      captureClockAddress({ time: { seconds: 0.5, frame: 15 } }, "time"),
      captureClockAddress({ time: { seconds: 0.5, frame: null } }, "time"),
    );
    assert.notEqual(
      captureClockAddress({ time: { seconds: 0.5, frame: null } }, "time"),
      captureClockAddress({ time: { seconds: 0.25, frame: null } }, "time"),
    );
  });

  test("adds the native frame when matching cells", (): void => {
    assert.notEqual(
      captureClockAddress({ time: { seconds: 0.5, frame: 15 } }, "cell"),
      captureClockAddress({ time: { seconds: 0.5, frame: 12 } }, "cell"),
    );
  });
});
