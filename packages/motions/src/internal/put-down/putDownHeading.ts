import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A vertical forward axis has no heading. Read yaw from the horizontal
 * right axis there, so rounding a quarter turn cannot reverse the prop. */
export function putDownHeading(rotation: IAutoMovieQuaternion): number {
  const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  if (Math.hypot(forward.x, forward.z) > 8 * Number.EPSILON)
    return (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
  const right: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    { x: 1, y: 0, z: 0 },
  );
  return (Math.atan2(-right.z, right.x) * 180) / Math.PI;
}
