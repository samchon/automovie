import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** A change of acceleration has no impulse when the position and velocity agree. */
export function joinsCarrier(place: IAutoMovieStagedCurve, second: number): boolean {
  const left = new Float64Array(3), right = new Float64Array(3);
  const prior = new Float64Array(3), next = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, second, "left", left, prior);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, second, "right", right, next);
  return left.every((one, axis) => one === right[axis] && prior[axis] === next[axis]);
}
