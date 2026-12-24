import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieRecoveryEventCurveSource,
} from "@automovie/interface";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";

/**
 * Read the sole native Bernstein control net of a supplied millimetre event
 * occurrence.
 */
export function readRecoveryFullParentControls(
  source: IAutoMovieRecoveryEventCurveSource,
): AutoMovieCubicBezierControls3 {
  const curve: IAutoMovieRecoveryEventCurveSource["curve"] = source.curve;
  if (
    curve.spans.length !== 1 ||
    curve.phaseIntervals.length !== 1 ||
    curve.phaseIntervals[0]! <= 0
  )
    throw new RecoveryRefusal(
      "invalid-input",
      "A native event authority requires one millimetre cubic and its original positive phase width",
    );
  return curve.spans[0]!;
}
