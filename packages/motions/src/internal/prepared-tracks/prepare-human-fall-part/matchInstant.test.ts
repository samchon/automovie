import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { matchInstant } from "./matchInstant";
import { sameInstant } from "./sameInstant";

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
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "open" &&
        error.reason.includes("measured second 2.3"),
    );
  });

  test("refuses a set second on a fall without a canopy, and an unset one", () => {
    assert.throws(
      () => matchInstant("open", 1, undefined),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.reason.includes("no canopy"),
    );
    assert.throws(
      () => matchInstant("open", undefined, 1),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.value === undefined,
    );
  });
});
