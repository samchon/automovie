import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** The next position on the observed line of travel. */
export function predict(
  current: IAutoMovieVector3,
  previous: IAutoMovieVector3,
  steps: number,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    current,
    AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.subtract(current, previous),
      steps,
    ),
  );
}
