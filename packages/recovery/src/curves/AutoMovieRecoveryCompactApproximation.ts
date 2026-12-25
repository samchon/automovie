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

/**
 * Fits compact planar coefficient pieces to a registered source chart.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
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
   * Fits tangent-constrained Bernstein pieces of the caller's degrees.
   *
   * Options admit conic candidates. A piece is retained when a bound of its
   * distance to the source, over the whole interval and in millimetres, is
   * within the tolerance. Complete means that the pieces cover the domain within
   * the work limits.
   */
  export function approximate(
    curve: IAutoMoviePiecewisePlanarCurveSource,
    options: IAutoMovieCompactCurveApproximation.IOptions,
  ): IAutoMovieCompactCurveApproximation.IResult {
    return approximateRecoveryCompactCurve(curve, options);
  }
}
