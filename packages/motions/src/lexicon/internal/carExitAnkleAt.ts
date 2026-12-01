import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { motionIntervalProgress } from "../../compose/internal/motionIntervalProgress";

/*
 * Prepare the car exit's ankle path. The ankle lifts inside, crosses above the
 * sill at the supplied minimum clearance height and lowers outside. The
 * highest point of the path is fixed here.
 */
export function prepareCarExitAnkleAt(
  start: IAutoMovieVector3,
  sill: IAutoMovieVector3,
  end: IAutoMovieVector3,
  clearanceHeight: number,
  liftShare: number,
): (ratio: number) => IAutoMovieVector3 {
  const high: number = Math.max(start.y, end.y, clearanceHeight);
  return (ratio: number): IAutoMovieVector3 => {
    const at: IAutoMovieVector3 =
      ratio <= 0.5
        ? AutoMovieEngineVector3.lerp(
            start,
            sill,
            motionIntervalProgress(liftShare, 0.5, ratio),
          )
        : AutoMovieEngineVector3.lerp(
            sill,
            end,
            motionIntervalProgress(0.5, 1 - liftShare, ratio),
          );
    const height: number =
      ratio < 0.5
        ? start.y +
          (high - start.y) * motionIntervalProgress(0, liftShare, ratio)
        : end.y +
          (high - end.y) *
            (1 - motionIntervalProgress(1 - liftShare, 1, ratio));
    return { ...at, y: height };
  };
}
