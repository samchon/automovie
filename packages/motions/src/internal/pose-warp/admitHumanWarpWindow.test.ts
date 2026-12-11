import assert from "node:assert/strict";
import { test } from "vitest";
import { admitHumanWarpWindow } from "./admitHumanWarpWindow";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

function refusesAt(time: number): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    isHumanMotionAbort(error) &&
    error.kind === "parameter" &&
    error.axis === "time" &&
    error.value === time;
}

test("admits a landing after the window opens", () => {
  assert.equal(admitHumanWarpWindow(1.25, 1), 1.25);
  assert.equal(admitHumanWarpWindow(Number.MIN_VALUE, 0), Number.MIN_VALUE);
});

test("refuses a landing at or before the opening on the time axis", () => {
  assert.throws((): number => admitHumanWarpWindow(1, 1), refusesAt(1));
  assert.throws((): number => admitHumanWarpWindow(0.5, 1), refusesAt(0.5));
});
