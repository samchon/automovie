import type {
  AutoMovieVector2Tuple,
  IAutoMovieCompactCurveApproximation,
  IAutoMoviePiecewisePlanarCurveSource,
  IAutoMovieRegisteredPlanarCurvePiece,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCurveBundle,
  IAutoMovieRecoveryError,
  IAutoMovieRecoverySections,
} from "../internal/contracts";

import {
  approximateRecoveryCompactCurve,
} from "../internal/compact-approximation/approximateRecoveryCompactCurve";
import {
  countRecoveryCompactScalars,
} from "../internal/compact-approximation/countRecoveryCompactScalars";
import {
  evaluateRecoveryCompactCurve,
} from "../internal/compact-approximation/evaluateRecoveryCompactCurve";
import { prepareRecoveryPlanarSection } from "../internal/conic-approximation/prepareRecoveryPlanarSection";

/**
 * Fits compact planar coefficient pieces to a registered source chart.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryCompactApproximation {
  /**
   * Project one section for a compact polynomial fit in its physical plane.
   *
   * Pass the observed frame and station. Each Bernstein control must lie
   * within planeToleranceMm of that plane. Keep every source seam as an
   * observation knot. Split the fit at coordinate extrema, stationary points,
   * turns of at least cornerDegrees and the listed interior span starts
   * (zero-based). Use a threshold strictly between zero and 180 degrees.
   *
   * Carry winding and correspondence separately. Include the section fit
   * error and the plane offset in the final error budget.
   */
  export function fromSection(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    frame: IAutoMovieRecoverySections.IFrame,
    coordinateMm: number,
    planeToleranceMm: number,
    cornerDegrees: number,
    requiredSeams: readonly number[],
  ): IAutoMovieResult<IAutoMoviePiecewisePlanarCurveSource, IAutoMovieRecoveryError.IAdmission, null> {
    return prepareRecoveryPlanarSection(
      curve, frame, coordinateMm, planeToleranceMm, { cornerDegrees, requiredSeams },
    );
  }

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
