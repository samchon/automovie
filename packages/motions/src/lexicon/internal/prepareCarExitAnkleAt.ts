import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../../compose/internal/prepareMotionIntervalProgress";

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
  const toSill: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(start, sill);
  const toEnd: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(sill, end);
  return (ratio: number): IAutoMovieVector3 => {
    const first: boolean = ratio < 0.5;
    const at: IAutoMovieVector3 = first
      ? toSill(inward(ratio))
      : toEnd(outward(ratio));
    const height: number = first
      ? start.y + rise * lifting(ratio)
      : end.y + drop * (1 - lowering(ratio));
    return { ...at, y: height };
  };
}
