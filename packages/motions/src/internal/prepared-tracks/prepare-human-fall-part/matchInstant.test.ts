import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { matchInstant } from "./matchInstant";
import { sameInstant } from "./sameInstant";
import { isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

describe("matchInstant", () => {
  test("admits one second summed from its phases in either order", () => {
    // 0.6000000000000001 against 0.6.
    const forward: number = (0.1 + 0.2) + 0.3;
    const backward: number = 0.1 + (0.2 + 0.3);
    assert.notEqual(forward, backward);
    assert.equal(sameInstant(forward, backward), true);
    matchInstant("open", forward, backward);
  });

  test("tells a real difference from rounding", () => {
    assert.equal(sameInstant(2.3, 2.3 + 1e-9), false);
    assert.throws(
      () => matchInstant("open", 2.3 + 1e-9, 2.3),
      (error: unknown): boolean =>
        isHumanMotionAbort(error) &&
        error.axis === "open" &&
        error.reason.includes("measured second 2.3"),
    );
  });

  test("refuses a set second on a fall without a canopy, and an unset one", () => {
    assert.throws(
      () => matchInstant("open", 1, undefined),
      (error: unknown): boolean =>
        isHumanMotionAbort(error) &&
        error.reason.includes("no canopy"),
    );
    assert.throws(
      () => matchInstant("open", undefined, 1),
      (error: unknown): boolean =>
        isHumanMotionAbort(error) &&
        error.value === undefined,
    );
  });
});
