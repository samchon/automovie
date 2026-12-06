import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanTouchPathElbowOf } from "./prepareHumanTouchPathElbowOf";

/** Shoulders 0.2 m either side at 1.45 m, upper arms 0.3 m long. */
const BODY = {
  measure: { shoulderHalfWidth: 0.2, shoulderHeight: 1.45, upperArm: 0.3 },
} as IAutoMovieMotionHumanBody;

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-15, `${actual} vs ${expected}`);
}

describe("prepareHumanTouchPathElbowOf", () => {
  test("hangs the elbow an upper arm under the shoulder, on its side", () => {
    const left = prepareHumanTouchPathElbowOf(BODY, "left", "natural")({ root: { x: 0, y: 0, z: 0 }, yaw: 0 });
    near(left.x, 0.2);
    near(left.y, 1.15);
    near(left.z, 0);
    const right = prepareHumanTouchPathElbowOf(BODY, "right", "natural")({ root: { x: 0, y: 0, z: 0 }, yaw: 0 });
    near(right.x, -0.2);
  });

  test("holds a level elbow out to the side at the shoulder's height", () => {
    const left = prepareHumanTouchPathElbowOf(BODY, "left", "level")({ root: { x: 0, y: 0, z: 0 }, yaw: 0 });
    near(left.x, 0.5);
    near(left.y, 1.45);
  });

  test("carries the elbow with the root and turns it with the heading", () => {
    const of = prepareHumanTouchPathElbowOf(BODY, "left", "natural");
    const moved = of({ root: { x: 1, y: 0.1, z: -2 }, yaw: 0 });
    near(moved.x, 1.2);
    near(moved.y, 1.25);
    near(moved.z, -2);
    // Half a turn (180 degrees) about +Y takes the left elbow to the other side.
    const turned = of({ root: { x: 0, y: 0, z: 0 }, yaw: 180 });
    assert.ok(Math.abs(turned.x + 0.2) < 1e-12);
    assert.ok(Math.abs(turned.z) < 1e-12);
  });
});
