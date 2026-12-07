import assert from "node:assert/strict";
import { test } from "vitest";
import { wrapInspectionAngle } from "./wrapInspectionAngle";

test("wraps an angle into the half-open turn (-pi, pi]", () => {
  assert.equal(wrapInspectionAngle(0), 0);
  assert.equal(wrapInspectionAngle(Math.PI), Math.PI);
  assert.equal(wrapInspectionAngle(-Math.PI), Math.PI);
  assert.ok(Math.abs(wrapInspectionAngle(1.5 * Math.PI) - -0.5 * Math.PI) < 1e-15);
  assert.ok(Math.abs(wrapInspectionAngle(-1.5 * Math.PI) - 0.5 * Math.PI) < 1e-15);
  assert.ok(Math.abs(wrapInspectionAngle(5 * Math.PI + 0.25) - (-Math.PI + 0.25)) < 1e-12);
});
