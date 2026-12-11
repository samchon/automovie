import assert from "node:assert/strict";
import { test } from "vitest";
import { admitHumanStrokeClockWindow } from "./admitHumanStrokeClockWindow";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { describeHumanRefusalFeasible } from "../human-refusal-diagnostics/describeHumanRefusalFeasible";

test("admitHumanStrokeClockWindow admits whole cycles over a window that ends after it starts", () => {
  assert.doesNotThrow(() => admitHumanStrokeClockWindow(3, 1, 1.5));
});

test("admitHumanStrokeClockWindow refuses an empty or reversed window with the open range after its start", () => {
  for (const end of [1, 0.5])
    assert.throws(
      () => admitHumanStrokeClockWindow(3, 1, end),
      (error: unknown): boolean =>
        isHumanMotionAbort(error) &&
        error.axis === "until" &&
        error.value === end &&
        error.fix === "name an end instant after the start instant" &&
        describeHumanRefusalFeasible(error.feasible!) === "more than 1 s",
    );
});

test("admitHumanStrokeClockWindow refuses the count before the window", () => {
  assert.throws(
    () => admitHumanStrokeClockWindow(0, 1, 0),
    (error: unknown): boolean => isHumanMotionAbort(error) && error.axis === "count",
  );
});
