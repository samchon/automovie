import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../../compose/internal/motionIntervalProgress";

/*
 * Prepare the car exit's ankle path. The ankle lifts inside, crosses above the
 * sill at the supplied minimum clearance height and lowers outside. The
 * highest point of the path, its rises and the windows of its progress are
 * fixed here. The first half holds `[0, 0.5)` and the second `[0.5, 1]`.
 */
export function prepareCarExitAnkleAt(
  start: IAutoMovieVector3,
  sill: IAutoMovieVector3,
  end: IAutoMovieVector3,
  clearanceHeight: number,
  liftShare: number,
): (ratio: number) => IAutoMovieVector3 {
  const high: number = Math.max(start.y, end.y, clearanceHeight);
  const rise: number = high - start.y;
  const drop: number = high - end.y;
  const inward: (t: number) => number = prepareMotionIntervalProgress(
    liftShare,
    0.5,
  );
  const outward: (t: number) => number = prepareMotionIntervalProgress(
    0.5,
    1 - liftShare,
  );
  const lifting: (t: number) => number = prepareMotionIntervalProgress(
    0,
    liftShare,
  );
  const lowering: (t: number) => number = prepareMotionIntervalProgress(
    1 - liftShare,
    1,
  );
  return (ratio: number): IAutoMovieVector3 => {
    const first: boolean = ratio < 0.5;
    const at: IAutoMovieVector3 = first
      ? AutoMovieEngineVector3.lerp(start, sill, inward(ratio))
      : AutoMovieEngineVector3.lerp(sill, end, outward(ratio));
    const height: number = first
      ? start.y + rise * lifting(ratio)
      : end.y + drop * (1 - lowering(ratio));
    return { ...at, y: height };
  };
}
