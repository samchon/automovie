import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitWallTop } from "./admitWallTop";

describe("admitWallTop", () => {
  const measure = { hipHeight: 0.9, shoulderHeight: 1.45, upperArm: 0.3, forearm: 0.25 };
  const reach: number =
    0.5 * measure.hipHeight +
    measure.shoulderHeight +
    measure.upperArm +
    measure.forearm;

  test("admits a wall top at or below floor + reach", () => {
    assert.doesNotThrow(() => admitWallTop(reach, 0, measure, 0.5, "ledge"));
    assert.doesNotThrow(() => admitWallTop(0.2 + reach - 0.1, 0.2, measure, 0.5, "ledge"));
  });

  test("refuses a wall top beyond floor + reach with the exact feasible range", () => {
    assert.throws(
      () => admitWallTop(0.2 + reach + 0.05, 0.2, measure, 0.5, "ledge"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "top" &&
        error.value === "ledge" &&
        error.feasible?.kind === "range" &&
        error.feasible.maximum !== null &&
        Math.abs(error.feasible.maximum - reach) < 1e-12,
    );
  });
});
