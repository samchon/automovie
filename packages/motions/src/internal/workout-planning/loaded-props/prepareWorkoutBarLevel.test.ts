import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import { prepareWorkoutBarLevel } from "./prepareWorkoutBarLevel";

describe("prepareWorkoutBarLevel", () => {
  test("projects the forearm perpendicular to the level bar across-axis with opposite signs by hand side", () => {
    const right = prepareWorkoutBarLevel("right")(0, { x: 0.3, y: 0.4, z: 0.3 });
    assert.deepEqual(right.across, { x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(AutoMovieEngineVector3.dot(right.across, right.forward)) < 1e-12);
    assert.ok(Math.abs(AutoMovieEngineVector3.length(right.forward) - 1) < 1e-12);
    assert.ok(Math.abs(right.forward.y - 0.8) < 1e-12);
    assert.ok(Math.abs(right.forward.z - 0.6) < 1e-12);

    const left = prepareWorkoutBarLevel("left")(0, { x: 0, y: 0, z: 1 });
    assert.deepEqual(left.across, { x: -1, y: 0, z: 0 });
    assert.deepEqual(left.forward, { x: 0, y: 0, z: 1 });
  });

  test("falls back to knuckles-down (0, -1, 0) when the forearm is collinear with the bar", () => {
    const frame = prepareWorkoutBarLevel("right")(90, { x: 0, y: 0, z: -2 });
    assert.ok(Math.abs(frame.across.z + 1) < 1e-12);
    assert.deepEqual(frame.forward, { x: 0, y: -1, z: 0 });
  });
});
