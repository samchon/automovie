import {
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBallisticLaunchResult } from "./IBallisticLaunchResult";

/**
 * Solve closed-form ballistic launch velocity and flight time under constant
 * downward `gravity` from either a prescribed apex rise (`rise > 0`, `rise >=
 * delta.y`) or a prescribed flight `duration > 0`.
 *
 * Source: `RobotLocomotion/drake@a09e1934` (BSD-3-Clause),
 * `multibody/benchmarks/free_body/free_body.cc:115-128`,
 * `test/multibody_plant_free_body_test.cc:92-117`.
 */
export function solveBallisticLaunch(input: {
  readonly delta: IAutoMovieVector3;
  readonly gravity: number;
  readonly pushDuration: number;
  readonly rise?: number;
  readonly duration?: number;
  readonly enteredHorizontalVelocity?: { readonly x: number; readonly z: number };
}): IBallisticLaunchResult | null {
  const {
    delta,
    gravity,
    pushDuration,
    rise,
    duration,
    enteredHorizontalVelocity,
  } = input;
  if ((rise === undefined) === (duration === undefined) || gravity <= 0)
    return null;

  let seconds: number;
  let y: number;
  if (rise !== undefined) {
    if (rise <= 0 || rise < delta.y) return null;
    const up: number = Math.sqrt(rise / (gravity / 2));
    seconds = up + Math.sqrt((rise - delta.y) / (gravity / 2));
    y = gravity * up;
  } else {
    if (duration! <= 0) return null;
    seconds = duration!;
    y = delta.y / seconds + (gravity / 2) * seconds;
  }

  const interval: number = seconds + pushDuration / 2;
  if (seconds <= 0 || interval <= 0) return null;
  const velocity: IAutoMovieVector3 =
    enteredHorizontalVelocity !== undefined
      ? { x: enteredHorizontalVelocity.x, y, z: enteredHorizontalVelocity.z }
      : { x: delta.x / interval, y, z: delta.z / interval };
  // Detects arithmetic overflow in the closed-form ballistic launch calculation.
  if (
    MathOps.overflowsBinary64(interval) ||
    MathOps.overflowsBinary64(V.length(velocity))
  )
    return null;
  return { seconds, velocity };
}
