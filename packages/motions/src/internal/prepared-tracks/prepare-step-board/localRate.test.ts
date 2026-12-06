import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { localRate } from "./localRate";

describe("localRate", () => {
  // A carrier at (1, 0, 0) turned a quarter about +y and spinning about +y at
  // 1 rad/s: its local +x points along world -z.
  const frame: IAutoMovieMotionFrameSample = {
    transform: {
      position: { x: 1, y: 0, z: 0 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    },
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 1, z: 0 },
    acceleration: { x: 0, y: 0, z: 0 },
  };
  const point: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };

  test("reads no rate for a point carried at rest", () => {
    // The carrier's spin moves (2, 0, 0) at w x r = (0, 0, -1).
    near(localRate(frame, point, { x: 0, y: 0, z: -1 }), { x: 0, y: 0, z: 0 });
  });

  test("reads a slide along the carrier in the carrier's own axes", () => {
    // Sliding 0.5 m/s along local +x adds (0, 0, -0.5) in the world.
    near(localRate(frame, point, { x: 0, y: 0, z: -1.5 }), {
      x: 0.5,
      y: 0,
      z: 0,
    });
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const)
    assert.ok(
      Math.abs(actual[key] - expected[key]) < 1e-12,
      `${key}: ${actual[key]} against ${expected[key]}`,
    );
}
