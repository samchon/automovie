import assert from "node:assert/strict";
import { test } from "vitest";

import { admitPhaseDuration } from "./admitPhaseDuration";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

test("returns a length of 0 or more seconds as given, an unbounded one included", () => {
  for (const length of [0, 0.25, 3, Infinity])
    assert.equal(admitPhaseDuration("hold", length), length);
});

test("refuses a negative length on its axis with the range from 0 seconds", () => {
  for (const length of [-Number.MIN_VALUE, -0.5])
    assert.throws(
      (): unknown => admitPhaseDuration("phases.hold", length),
      (error: unknown): boolean =>
        isHumanMotionAbort(error) &&
        error.kind === "parameter" &&
        error.axis === "phases.hold" &&
        error.feasible?.kind === "range" &&
        error.feasible.minimum === 0 &&
        error.feasible.maximum === null,
    );
});
