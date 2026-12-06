import type { IAutoMoviePathFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { interpolatePathFrame } from "./interpolatePathFrame";

describe("interpolatePathFrame", (): void => {
  const NORTH: IAutoMoviePathFrame = {
    time: 0,
    position: { x: 0, y: 0, z: 0 },
    yawDeg: 0,
    tangent: { x: 0, y: 0, z: 1 },
  };
  const EAST: IAutoMoviePathFrame = {
    time: 2,
    position: { x: 4, y: 2, z: -2 },
    yawDeg: 90,
    tangent: { x: 1, y: 0, z: 0 },
  };

  function near(actual: number, expected: number): void {
    assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`);
  }

  test("blends position linearly and facing through the unit tangent", (): void => {
    const frame: IAutoMoviePathFrame = interpolatePathFrame([NORTH, EAST], 1);
    assert.equal(frame.time, 1);
    assert.deepEqual(frame.position, { x: 2, y: 1, z: -1 });
    // Halfway from north to east faces north-east.
    near(frame.tangent.x, Math.SQRT1_2);
    assert.equal(frame.tangent.y, 0);
    near(frame.tangent.z, Math.SQRT1_2);
    near(frame.yawDeg, 45);
  });

  test("finds the bracketing pair among many keyframes", (): void => {
    const SOUTH: IAutoMoviePathFrame = {
      time: 4,
      position: { x: 4, y: 2, z: -6 },
      yawDeg: 180,
      tangent: { x: 0, y: 0, z: -1 },
    };
    const frame: IAutoMoviePathFrame = interpolatePathFrame([NORTH, EAST, SOUTH], 3);
    assert.deepEqual(frame.position, { x: 4, y: 2, z: -4 });
    near(frame.tangent.x, Math.SQRT1_2);
    near(frame.tangent.z, -Math.SQRT1_2);
    near(frame.yawDeg, 135);
    // A keyframe's own time reads that keyframe.
    const keyed: IAutoMoviePathFrame = interpolatePathFrame([NORTH, EAST, SOUTH], 2);
    assert.equal(keyed.time, 2);
    assert.deepEqual(keyed.position, { x: 4, y: 2, z: -2 });
    assert.deepEqual(keyed.tangent, { x: 1, y: 0, z: 0 });
    near(keyed.yawDeg, 90);
  });

  test("keeps the earlier facing where opposite tangents cancel", (): void => {
    const BACK: IAutoMoviePathFrame = {
      ...EAST,
      position: { x: 0, y: 0, z: 2 },
      tangent: { x: 0, y: 0, z: -1 },
    };
    const frame: IAutoMoviePathFrame = interpolatePathFrame([NORTH, BACK], 1);
    assert.deepEqual(frame.tangent, { x: 0, y: 0, z: 1 });
    assert.notEqual(frame.tangent, NORTH.tangent);
    assert.equal(frame.yawDeg, 0);
  });

  test("reads a lone keyframe at the asked time", (): void => {
    assert.deepEqual(interpolatePathFrame([NORTH], 0.5), {
      time: 0.5,
      position: { x: 0, y: 0, z: 0 },
      yawDeg: 0,
      tangent: { x: 0, y: 0, z: 1 },
    });
  });
});
