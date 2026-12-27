import type {
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type { IAutoMovieRecoveryAnalyticPublication } from "../contracts";

/**
 * Tell why a published curve cannot stand for its saved original, or null when
 * it can.
 */
export function checkRecoveryCurveOverride(
  row: IAutoMovieRecoveryAnalyticPublication["curveOverrides"][number],
  original: IAutoMovieCubicBezierCurve64 | undefined,
): string | null {
  const curve: IAutoMovieCubicBezierCurve64 = row.curve;
  if (
    original === undefined ||
    curve.type !== "cubicBezier" ||
    curve.unit !== "mm" ||
    curve.phaseUnit !== "normalized" ||
    curve.closed !== original.closed ||
    curve.spans.length === 0 ||
    curve.phaseIntervals.length !== curve.spans.length ||
    !curve.phaseIntervals.every((width: number): boolean => width > 0) ||
    row.dataUpperEstimateMm < 0
  )
    return "A named override requires unique millimetre cubics and its separate numerical data estimate";
  for (let i: number = curve.closed ? 0 : 1; i < curve.spans.length; i++) {
    const a: Readonly<AutoMovieVector3Tuple> =
        curve.spans[(i + curve.spans.length - 1) % curve.spans.length]![3],
      b: Readonly<AutoMovieVector3Tuple> = curve.spans[i]![0];
    if (a.some((x: number, axis: number): boolean => x !== b[axis]))
      return "A named override must retain exact C0 endpoint authority";
  }
  return null;
}
