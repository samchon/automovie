import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** The next position on the observed line of travel. */
export function predict(
  current: IAutoMovieVector3,
  previous: IAutoMovieVector3,
  steps: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    current,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(current, previous),
      steps,
    ),
  );
}
