import type { IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import type {
  IAutoMovieRecoveryHermiteSpan,
} from "../reconstruction/IAutoMovieRecoveryHermiteSpan";

/**
 * Piecewise cubic Hermite coefficients retaining original identity and phase
 * widths.
 */
export interface IAutoMovieRecoveryHermiteCurve extends Omit<
  IAutoMovieCubicBezierCurve64,
  "type" | "spans"
> {
  /** Selects endpoint values and derivatives rather than Bernstein handles. */
  type: "cubicHermite";

  /** One endpoint record per original phase interval, in the original direction. */
  spans: readonly IAutoMovieRecoveryHermiteSpan[];
}
