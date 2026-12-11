import assert from "node:assert/strict";
import { test } from "vitest";
import { admitHumanRepeatCount } from "./admitHumanRepeatCount";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

test("admitHumanRepeatCount admits a positive whole count", () => {
  for (const count of [1, 2, 40]) assert.doesNotThrow(() => admitHumanRepeatCount(count));
});

test("admitHumanRepeatCount refuses zero, a negative or a fractional count on its axis", () => {
  for (const count of [0, -1, 1.5])
    assert.throws(
      () => admitHumanRepeatCount(count),
      (error: unknown): boolean => isHumanMotionAbort(error) && error.axis === "count" && error.value === count,
    );
});
