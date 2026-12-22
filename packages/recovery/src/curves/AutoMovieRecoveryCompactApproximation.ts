import type {
  AutoMovieVector2Tuple,
  IAutoMovieCompactCurveApproximation,
  IAutoMoviePiecewisePlanarCurveSource,
  IAutoMovieRegisteredPlanarCurvePiece,
} from "@automovie/interface";

import {
  approximateRecoveryCompactCurve,
} from "../internal/compact-approximation/approximateRecoveryCompactCurve";
import {
  countRecoveryCompactScalars,
} from "../internal/compact-approximation/countRecoveryCompactScalars";
import {
  evaluateRecoveryCompactCurve,
} from "../internal/compact-approximation/evaluateRecoveryCompactCurve";

/** Fits compact planar coefficient pieces to a registered source chart. */
export namespace AutoMovieRecoveryCompactApproximation {
  /**
   * Evaluates one saved planar piece at its normalized parameter in [0, 1]. The
   * coordinates use the piece's planar millimetre frame.
   */
  export function evaluate(
    piece: IAutoMovieRegisteredPlanarCurvePiece,
    u: number,
  ): Readonly<AutoMovieVector2Tuple> {
    return evaluateRecoveryCompactCurve(piece, u);
  }

  /**
   * Counts the planar scalar representation in saved piece order. Each piece
   * adds its control coordinates and three metadata scalars. Exact shared
   * adjacent endpoints count once.
   */
  export function storedScalars(
    pieces: readonly IAutoMovieRegisteredPlanarCurvePiece[],
  ): number {
    return countRecoveryCompactScalars(pieces);
  }

  /**
   * Fits tangent-constrained Bernstein pieces of degrees three to five.
   *
   * Options admit conic candidates. Source knots guide coverage and held-out
   * samples qualify correspondence in millimetres within work limits. Complete
   * indicates sampled qualification on admitted charts.
   */
  export function approximate(
    curve: IAutoMoviePiecewisePlanarCurveSource,
    options: IAutoMovieCompactCurveApproximation.IOptions,
  ): IAutoMovieCompactCurveApproximation.IResult {
    return approximateRecoveryCompactCurve(curve, options);
  }
}
