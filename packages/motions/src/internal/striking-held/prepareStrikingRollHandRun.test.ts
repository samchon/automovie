import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareStrikingRollHandRun } from "./prepareStrikingRollHandRun";

describe("prepareStrikingRollHandRun", () => {
  test("tilts along about aside, then revolves about along, preserving unit length", () => {
    // along = +Z, aside = +X.
    // Tilt +90 deg about +X sends +Z to -Y (since X x Z = -Y).
    const run = prepareStrikingRollHandRun({ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 });
    const zero = run(0, 45);
    assert.ok(Math.hypot(zero.x, zero.y, zero.z - 1) < 1e-12);

    const tilted = run(90, 0);
    assert.ok(Math.hypot(tilted.x, tilted.y + 1, tilted.z) < 1e-12);

    // Rotating -Y by +90 deg about +Z sends -Y to +X (since Z x (-Y) = +X).
    const revolved = run(90, 90);
    assert.ok(Math.hypot(revolved.x - 1, revolved.y, revolved.z) < 1e-12);
  });
});
