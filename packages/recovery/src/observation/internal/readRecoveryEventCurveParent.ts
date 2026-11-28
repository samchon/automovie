import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieRecoveryEventCurveSource,
} from "@automovie/interface";

/*
 * Admit the single complete Bernstein curve supplying an event occurrence.
 * Hermite storage must first pass through the declared basis converter.
 */
export function readRecoveryEventCurveParent(
  source: IAutoMovieRecoveryEventCurveSource,
): AutoMovieCubicBezierControls3 {
  const curve: IAutoMovieRecoveryEventCurveSource["curve"] = source.curve;
  if (
    curve.spans.length !== 1 ||
    curve.phaseIntervals.length !== 1 ||
    curve.phaseIntervals[0]! <= 0
  )
    throw new Error(
      "A native event authority requires one millimetre cubic and its original positive phase width",
    );
  return curve.spans[0]!;
}
