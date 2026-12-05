import type {
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLaunchPropProjectile } from "./prepareLaunchPropProjectile";

describe("prepareLaunchPropProjectile", () => {
  test("flies an unaimed ball by its rotated sphere centre at the published velocity", () => {
    const fly = prepareLaunchPropProjectile(RELEASE, undefined);
    const projectile: IAutoMovieProjectile = fly(ORIGIN, QUARTER_YAW);
    assert.deepStrictEqual(projectile.velocity, RELEASE.velocity);
    assert.ok(Math.abs(projectile.origin.x - (ORIGIN.x - 0.05)) < 1e-12);
    assert.equal(projectile.origin.y, ORIGIN.y);
    assert.ok(Math.abs(projectile.origin.z - ORIGIN.z) < 1e-12);
    assert.deepStrictEqual(projectile.attitude, { kind: "fixed", rotation: QUARTER_YAW });
    assert.equal(projectile.drag, undefined);
  });

  test("aims a timed release through its point from the displayed centre", () => {
    const point: IAutoMovieVector3 = { x: 0.25, y: 1.3, z: 0 };
    const fly = prepareLaunchPropProjectile(
      { ...RELEASE, sphere: undefined, aim: { point, duration: 0.8 } },
      undefined,
    );
    const { origin, velocity, gravity }: IAutoMovieProjectile = fly(ORIGIN, IDENTITY);
    const at = (axis: "x" | "y" | "z"): number =>
      origin[axis] + velocity[axis] * 0.8 + 0.5 * gravity[axis] * 0.8 ** 2;
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(at(axis) - point[axis]) < 1e-12, axis);
  });

  test("refuses a zero-duration aim while preparing, reading the aim once", () => {
    let reads: number = 0;
    const launch: IAutoMovieMotionPropLaunch = {
      ...RELEASE,
      get aim(): IAutoMovieMotionPropLaunch["aim"] {
        ++reads;
        return { point: ORIGIN, duration: 0 };
      },
    };
    assert.throws(
      () => prepareLaunchPropProjectile(launch, undefined),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "aim",
    );
    assert.equal(reads, 1);
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 0.25, y: 1.3, z: 8 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER_YAW: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};
const RELEASE: IAutoMovieMotionPropLaunch = {
  prop: "ball",
  time: 0,
  point: ORIGIN,
  velocity: { x: 0, y: 3.92266, z: -10 },
  sphere: { radius: 0.12, centre: { x: 0, y: 0, z: -0.05 } },
};
