import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanTraceRatioTimes } from "./humanTraceRatioTimes";

function refusedOn(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}

describe("humanTraceRatioTimes", () => {
  test("places each ratio of the window on the action clock", () => {
    // Window [2, 6]: 0 → 2, 0.25 → 3, 0.5 → 4, 1 → 6.
    assert.deepEqual(humanTraceRatioTimes([0, 0.25, 0.5, 1], 4, 2, 6, "trace"), [2, 3, 4, 6]);
  });

  test("refuses ratios that miss a point, an end or their order", () => {
    for (const ratios of [
      [0, 1],
      [0.1, 0.5, 1],
      [0, 0.5, 0.9],
      [0, 0.5, 0.5],
      [0, 0.6, 0.4, 1],
    ])
      assert.throws(
        () => humanTraceRatioTimes(ratios, ratios.length === 2 ? 3 : ratios.length, 0, 1, "trace"),
        refusedOn("ratios"),
        ratios.join(", "),
      );
  });

  test("refuses an open window through the key-second admission", () => {
    assert.throws(() => humanTraceRatioTimes([0, 1], 2, 0, Infinity, "trace"), refusedOn("end"));
  });
});
