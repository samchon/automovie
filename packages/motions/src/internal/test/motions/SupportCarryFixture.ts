import assert from "node:assert/strict";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/** A moving bench and a rounding check shared by the support carry suites. */
export namespace SupportCarryFixture {
  /** Rounding of a few rotations, metres and degrees. */
  export const ROUNDING: number = 1e-9;

  /** The quarter turn to the left about world up. */
  export const QUARTER: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    90,
  );

  /** A bench at x = 1 m that moves to x = 3 m and turns a quarter by 2 s. */
  export function bench(second: number): IAutoMovieRigidTransform {
    return second === 0
      ? { position: { x: 1, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() }
      : { position: { x: 3, y: 0, z: 0 }, rotation: QUARTER };
  }

  /** Assert two points agree within the rounding. */
  export function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(
        Math.abs(actual[axis] - expected[axis]) <= ROUNDING,
        `${axis}: ${actual[axis]} vs ${expected[axis]}`,
      );
  }
}
