import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { pointRate } from "./pointRate";

describe("pointRate", () => {
  test("moves a point at rest on a sliding support with the support", () => {
    const frame: IAutoMovieMotionFrameSample = sample(
      { x: 1, y: 2, z: 3 },
      { x: 0.5, y: -1, z: 0 },
      { x: 0, y: 0, z: 0 },
    );
    assert.deepEqual(pointRate(frame, { x: 4, y: 0, z: -2 }), {
      x: 0.5,
      y: -1,
      z: 0,
    });
  });

  test("agrees with a finite difference of a turning, sliding support", () => {
    const centre: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const velocity: IAutoMovieVector3 = { x: 0.5, y: 0, z: -0.25 };
    const axis: IAutoMovieVector3 = normalize({ x: 1, y: 2, z: -2 });
    const speed: number = 1.5;
    const local: IAutoMovieVector3 = { x: 0.3, y: -0.4, z: 0.8 };
    const at = (t: number): IAutoMovieVector3 => {
      const turned: IAutoMovieVector3 = rodrigues(axis, speed * t, local);
      return {
        x: centre.x + velocity.x * t + turned.x,
        y: centre.y + velocity.y * t + turned.y,
        z: centre.z + velocity.z * t + turned.z,
      };
    };
    const h: number = 1e-6;
    const ahead: IAutoMovieVector3 = at(h);
    const behind: IAutoMovieVector3 = at(-h);
    const expected: IAutoMovieVector3 = {
      x: (ahead.x - behind.x) / (2 * h),
      y: (ahead.y - behind.y) / (2 * h),
      z: (ahead.z - behind.z) / (2 * h),
    };
    const actual: IAutoMovieVector3 = pointRate(
      sample(centre, velocity, {
        x: axis.x * speed,
        y: axis.y * speed,
        z: axis.z * speed,
      }),
      at(0),
    );
    for (const key of ["x", "y", "z"] as const)
      assert.ok(Math.abs(actual[key] - expected[key]) < 1e-6, key);
  });
});

function sample(
  position: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  angularVelocity: IAutoMovieVector3,
): IAutoMovieMotionFrameSample {
  return {
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    velocity,
    angularVelocity,
    acceleration: { x: 0, y: 0, z: 0 },
  };
}

function normalize(v: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / length, y: v.y / length, z: v.z / length };
}

/** Rotate `v` by `angle` about the unit `axis` (Rodrigues' formula). */
function rodrigues(
  axis: IAutoMovieVector3,
  angle: number,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  const dot: number = axis.x * v.x + axis.y * v.y + axis.z * v.z;
  const cross: IAutoMovieVector3 = {
    x: axis.y * v.z - axis.z * v.y,
    y: axis.z * v.x - axis.x * v.z,
    z: axis.x * v.y - axis.y * v.x,
  };
  return {
    x: v.x * c + cross.x * s + axis.x * dot * (1 - c),
    y: v.y * c + cross.y * s + axis.y * dot * (1 - c),
    z: v.z * c + cross.z * s + axis.z * dot * (1 - c),
  };
}
