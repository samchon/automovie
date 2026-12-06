import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(from);
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(to);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
  const sine: number = AutoMovieEngineVector3.length(axis);
  if (sine < 1e-9) return () => AutoMovieEngineQuaternion.identity();
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.scale(axis, 1 / sine);
  const angle: number = Math.atan2(sine, AutoMovieEngineVector3.dot(a, b));
  const turn: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(unit);
  return (ratio: number): IAutoMovieQuaternion =>
    turn((ratio * angle) / AutoMovieEngineQuaternion.DEG2RAD);
}
