import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type { AutoMovieCubicBezierControls3 } from "@automovie/interface";
import type { IAutoMovieRecoveryHermiteSpan } from "../contracts";

/**
 * Recover a cubic's four controls in millimetres, or null on handle overflow.
 *
 * A degree-three Bernstein curve has four controls. Each endpoint derivative
 * in mm per phase unit times the span width divided by three gives the
 * oriented displacement from one control to the next.
 *
 * @reference [Shene, Derivatives of a Bézier Curve](https://pages.mtu.edu/~shene/COURSES/cs3621/NOTES/spline/Bezier/bezier-der.html) derives the two endpoint differences.
 */
export function readRecoveryBezierSpan(
  span: IAutoMovieRecoveryHermiteSpan,
  width: number,
): AutoMovieCubicBezierControls3 | null {
  const controls: AutoMovieCubicBezierControls3 =
    AutoMovieGeometryCurveMath64.hermite(
      AutoMovieGeometryCurveMath64.clone(span.start),
      AutoMovieGeometryCurveMath64.clone(span.end),
      AutoMovieGeometryCurveMath64.clone(span.startDerivative),
      AutoMovieGeometryCurveMath64.clone(span.endDerivative),
      width,
    );
  // Scaling the derivative or adding its displacement can overflow binary64.
  for (const handle of [controls[1], controls[2]])
    for (const value of handle)
      if (Math.abs(value) === Infinity) return null;
  return controls;
}
