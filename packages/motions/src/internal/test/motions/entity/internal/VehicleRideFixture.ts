import assert from "node:assert/strict";
import type { IAutoMovieMotionTrajectory, IAutoMovieVector3 } from "@automovie/interface";

/** A turning trajectory state, its path and a support square shared by the vehicle ride suites. */
export namespace VehicleRideFixture {
  /** Four support samples on a 2 m square, 0.5 m below the chassis. */
  export const square: readonly IAutoMovieVector3[] = [
    { x: -1, y: -0.5, z: -1 },
    { x: 1, y: -0.5, z: -1 },
    { x: -1, y: -0.5, z: 1 },
    { x: 1, y: -0.5, z: 1 },
  ];

  /** A level 4 m turn accelerating from 3 m/s at 2 m/s², placed facing -Z. */
  export function state(second: number): IAutoMovieMotionTrajectory.IState {
    return {
      distance: 3 * second + second * second,
      speed: 3 + 2 * second,
      acceleration: 2,
      jerk: 0,
      progress: 3 * second + second * second,
      grade: 0,
      curvature: 0.25,
      curvatureRate: 0,
      curvatureSecond: 0,
      reverse: false,
      placement: {
        translation: { x: 3, y: 6, z: 4 },
        rotation: { x: 0, y: 1, z: 0, w: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
  }

  /** A quarter-second plan read through `at` that fails when its clock is inverted. */
  export function path(
    at: IAutoMovieMotionTrajectory.IPlan["at"],
  ): IAutoMovieMotionTrajectory.IPlan {
    return {
      kind: "plan",
      trajectory: {
        kind: "timed",
        samples: [{ time: 0, x: 3, z: 4 }, { time: 0.25, x: 3, z: 5 }],
      },
      length: 1,
      end: 0.25,
      peak: 8,
      instants: [],
      bends: [],
      legSpans: [],
      steps: [],
      easements: [],
      knots: [0, 0.125, 0.25],
      profile: null,
      when: () => assert.fail("A ride adapter must not invert the path clock"),
      at,
    };
  }

  /** Asserts two numbers agree within 1e-12. */
  export function close(actual: number, expected: number): void {
    assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} != ${expected}`);
  }
}
