import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admitStepMovingOpening } from "./admitStepMovingOpening";

test("admits a continuing gait placed at the cut itself", () => {
  assert.doesNotThrow(() => admitStepMovingOpening(0));
});

test("refuses a continuing gait that holds in front of the cut", () => {
  for (const opening of [0.25, -0.1]) {
    assert.throws(
      () => admitStepMovingOpening(opening),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "cut" &&
        error.axis === "start" &&
        error.value === opening,
    );
  }
});
