import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** A position error as a ratio of the refinement tolerance. */
export function positionError(
  actual: IAutoMovieVector3,
  target: IAutoMovieVector3,
): number {
  return AutoMovieCoreVector3.distance(actual, target) /
    AutoMovieCoreFilmTolerance.REFINEMENT;
}
