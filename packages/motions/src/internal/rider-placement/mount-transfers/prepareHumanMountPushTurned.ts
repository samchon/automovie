import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A ratio of the shortest turn taking one direction onto another.
 */
export function prepareHumanMountPushTurned(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (ratio: number) => IAutoMovieQuaternion {
  const a: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(from);
  const b: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(to);
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(a, b);
  const sine: number = AutoMovieCoreVector3.length(axis);
  if (sine < 1e-9) return () => AutoMovieCoreQuaternion.identity();
  const unit: IAutoMovieVector3 = AutoMovieCoreVector3.scale(axis, 1 / sine);
  const angle: number = Math.atan2(sine, AutoMovieCoreVector3.dot(a, b));
  const turn: (angle: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(unit);
  return (ratio: number): IAutoMovieQuaternion =>
    turn((ratio * angle) / AutoMovieCoreQuaternion.DEG2RAD);
}
