import { AutoMovieEngineMotionBound } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { coversCell } from "./coversCell";

/** The speed bound of a world translation held or affine on one cell. */
export function translationSpeed(
  curve: IAutoMovieMotionHumanPreparedCurve,
  window: IAutoMovieMotionInterval,
): number | undefined {
  if (curve.width !== 3) return undefined;
  if (curve.times.length === 1 && curve.degree === 0) return 0;
  if (curve.degree !== 1 || !coversCell(curve.times, window)) return undefined;
  const [, x, , y, , z] = curve.coefficients;
  return AutoMovieEngineMotionBound.chainSpeed(
    Math.abs(x!),
    [1, 1],
    [Math.abs(y!), Math.abs(z!)],
  );
}
