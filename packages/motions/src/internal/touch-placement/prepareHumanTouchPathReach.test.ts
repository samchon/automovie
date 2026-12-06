import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanTouchPathReach } from "./prepareHumanTouchPathReach";

/** Shoulders 0.2 m either side at 1.45 m, upper arms 0.3 m long. */
const BODY = {
  measure: { shoulderHalfWidth: 0.2, shoulderHeight: 1.45, upperArm: 0.3 },
} as IAutoMovieMotionHumanBody;
const POSTURE = { root: { x: 0, y: 0, z: 0 }, yaw: 0 };

describe("prepareHumanTouchPathReach", () => {
  const reach = prepareHumanTouchPathReach(BODY, "left");

  test("points from the hanging elbow straight to the place, end on", () => {
    // The left elbow hangs at (0.2, 1.15, 0); the place lies (0.2, 0.1, 0.3) from it.
    const way = reach(POSTURE, { x: 0.4, y: 1.25, z: 0.3 });
    const n: number = Math.hypot(0.2, 0.1, 0.3);
    assert.ok(Math.abs(way.x - 0.2 / n) < 1e-12);
    assert.ok(Math.abs(way.y - 0.1 / n) < 1e-12);
    assert.ok(Math.abs(way.z - 0.3 / n) < 1e-12);
  });

  test("points from a solved elbow when given one", () => {
    assert.deepEqual(reach(POSTURE, { x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 1 }), { x: 0, y: 0, z: 1 });
  });

  test("points straight up for a place on the elbow", () => {
    const place = { x: 0.4, y: 1.25, z: 0.3 };
    assert.deepEqual(reach(POSTURE, place, place), { x: 0, y: 1, z: 0 });
  });
});
