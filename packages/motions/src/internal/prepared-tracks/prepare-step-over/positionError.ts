import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** A position error as a ratio of the refinement tolerance. */
export function positionError(actual: IAutoMovieVector3, target: IAutoMovieVector3): number {
  return AutoMovieEngineVector3.distance(actual, target) / AutoMovieEngineFilmTolerance.REFINEMENT;
}
