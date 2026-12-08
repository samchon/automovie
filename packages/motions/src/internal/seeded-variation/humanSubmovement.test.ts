import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanSubmovement } from "./humanSubmovement";

describe("humanSubmovement", () => {
  test("normalizes stroke durations onto [0, 1] and evaluates minimum-jerk progress across strokes", () => {
    // Two strokes: duration 1 (amplitude 0.8) and duration 3 (amplitude 0.2) => split at 0.25.
    const movement = humanSubmovement(
      [
        { duration: 1, amplitude: 0.8 },
        { duration: 3, amplitude: 0.2 },
      ],
      [],
    );
    assert.equal(movement.strokes.length, 2);
    assert.equal(movement.strokes[0]!.start, 0);
    assert.ok(Math.abs(movement.strokes[0]!.end - 0.25) < 1e-12);
    assert.ok(Math.abs(movement.strokes[1]!.start - 0.25) < 1e-12);
    assert.equal(movement.strokes[1]!.end, 1);

    // Minimum-jerk is symmetric: share(0)=0, share(0.5)=0.5, share(1)=1.
    assert.ok(Math.abs(movement.ratio(0) - 0) < 1e-12);
    assert.ok(Math.abs(movement.ratio(0.125) - 0.4) < 1e-12);
    assert.ok(Math.abs(movement.ratio(0.25) - 0.8) < 1e-12);
    assert.ok(Math.abs(movement.ratio(0.625) - 0.9) < 1e-12);
    assert.ok(Math.abs(movement.ratio(1) - 1) < 1e-12);
  });

  test("handles a zero-duration stroke cleanly as a step at its start", () => {
    const movement = humanSubmovement(
      [
        { duration: 1, amplitude: 0.6 },
        { duration: 0, amplitude: 0.4 },
      ],
      [],
    );
    assert.ok(Math.abs(movement.ratio(0.5) - 0.3) < 1e-12);
    assert.ok(Math.abs(movement.ratio(1) - 1) < 1e-12);
  });
});
