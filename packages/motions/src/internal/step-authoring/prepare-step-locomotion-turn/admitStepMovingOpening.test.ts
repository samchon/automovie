import assert from "node:assert/strict";
import { test } from "vitest";
import { admitStepMovingOpening } from "./admitStepMovingOpening";
import { isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

test("admits a continuing gait placed at the cut itself", () => {
  assert.doesNotThrow(() => admitStepMovingOpening(0));
});

test("refuses a continuing gait that holds in front of the cut", () => {
  for (const opening of [0.25, -0.1]) {
    assert.throws(
      () => admitStepMovingOpening(opening),
      (error: unknown): boolean =>
        isHumanMotionAbort(error) &&
        error.kind === "cut" &&
        error.axis === "start" &&
        error.value === opening,
    );
  }
});
