import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareLayHumanTouchPath } from "./prepareLayHumanTouchPath";

/** Shoulders 0.2 m either side at 1.45 m, upper arms 0.3 m long. */
const BODY = {
  measure: { shoulderHalfWidth: 0.2, shoulderHeight: 1.45, upperArm: 0.3 },
} as IAutoMovieMotionHumanBody;

/** The left elbow, hanging, for a body standing at the origin facing +Z. */
const ELBOW: IAutoMovieVector3 = { x: 0.2, y: 1.15, z: 0 };
const POSTURE = { root: { x: 0, y: 0, z: 0 }, yaw: 0 };
const NORMAL: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const FALLBACK: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

function plus(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: ELBOW.x + v.x, y: ELBOW.y + v.y, z: ELBOW.z + v.z };
}

describe("prepareLayHumanTouchPath", () => {
  const lay = prepareLayHumanTouchPath(BODY, "left");

  test("lays the hand from the elbow across the region's normal", () => {
    // (0.2, 0.1, 0.3) less its +Z part is (0.2, 0.1, 0), normalized.
    const way = lay(POSTURE, plus({ x: 0.2, y: 0.1, z: 0.3 }), NORMAL, FALLBACK);
    const n: number = Math.hypot(0.2, 0.1);
    assert.ok(Math.abs(way.x - 0.2 / n) < 1e-12);
    assert.ok(Math.abs(way.y - 0.1 / n) < 1e-12);
    assert.ok(Math.abs(way.z) < 1e-12);
  });

  test("falls back when the way runs within 0.3 of its length of the normal", () => {
    assert.equal(lay(POSTURE, plus({ x: 0, y: 0, z: 0.3 }), NORMAL, FALLBACK), FALLBACK);
    // An across part of 0.25 of the way is still too near; 0.31 is not.
    assert.equal(lay(POSTURE, plus({ x: 0.25, y: 0, z: Math.sqrt(1 - 0.25 ** 2) }), NORMAL, FALLBACK), FALLBACK);
    assert.notEqual(lay(POSTURE, plus({ x: 0.31, y: 0, z: Math.sqrt(1 - 0.31 ** 2) }), NORMAL, FALLBACK), FALLBACK);
  });
});
