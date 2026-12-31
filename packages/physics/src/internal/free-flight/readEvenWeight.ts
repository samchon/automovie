import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { STATE } from "./STATE";
import { afterKnot } from "./afterKnot";

/**
 * Add forces that depend neither on place, speed nor time to the acceleration of free fall.
 *
 * @param mass Kilograms.
 * @returns Metres per second squared, or `null` where a force changes within the time.
 */
export function readEvenWeight(
  gravity: IAutoMovieVector3,
  outside: AutoMoviePhysicsInfluencePreparing.IReader,
  mass: number,
  from: number,
  to: number,
): IAutoMovieVector3 | null {
  if (
    (!outside.even && !(outside.evenFrom !== undefined && from >= outside.evenFrom)) || outside.limits.length > 0 ||
    (outside.jumps[afterKnot(outside.jumps, from)] ?? Infinity) < to
  )
    return null;
  const state: Float64Array = new Float64Array(STATE);
  const force: Float64Array = new Float64Array(6);
  state[6] = 1;
  outside.read(from, state, force);
  return AutoMovieGeometryVector3.addScaled(gravity, { x: force[0], y: force[1], z: force[2] }, 1 / mass);
}
