import type {
  AutoMovieVector2Tuple,
  IAutoMovieCompactCurveApproximation,
  IAutoMovieCubicCriticalParameters,
  IAutoMoviePiecewisePlanarCurveSource,
  IAutoMovieRecoveryCurveBundle,
  IAutoMovieRecoveryError,
  IAutoMovieRecoverySections,
  IAutoMovieRegisteredPlanarCurvePiece,
  IAutoMovieResult,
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
import {
  findRecoveryCubicCriticalParameters,
} from "../internal/compact-approximation/findRecoveryCubicCriticalParameters";
import {
  prepareRecoveryPlanarSection,
} from "../internal/compact-approximation/prepareRecoveryPlanarSection";

/** Fits compact planar coefficient pieces to a registered source chart. */
export namespace AutoMovieRecoveryCompactApproximation {
  /**
   * Project one observed cubic into a registered section chart. Supply the
   * loop's curve, the common frame and the cut coordinate from observeSections.
   * For observePolyline, supply the plane in which the points were measured.
   *
   * The returned source owns its polynomial coefficients and preserves the
   * saved phase widths. Span seams, stationary points and coordinate
   * extrema become mandatory breaks. Curvature zeros also split a span
   * unless both velocity components are constant to working precision,
   * in which case they remain observation knots. These numerical root
   * candidates do not certify every feature. Retain loop winding and
   * cross-section correspondence separately. The plane allowance, original
   * polyline fit error and subsequent approximation error are independent.
   *
   * @param curve Connected millimetre Bernstein or Hermite contour.
   * @param frame Right-handed orthonormal frame with a millimetre origin.
   * @param coordinateMm Signed station displacement along the frame normal.
   * @param planeToleranceMm Maximum absolute normal offset of a Bernstein
   *   control from the requested plane, in millimetres. Zero requires an
   *   exact match in the working coordinates.
   * @returns A source for {@link approximate}. Invalid geometry returns
   *   located admission findings. A query outside the saved phase interval
   *   throws a RangeError.
   */
  export function fromSection(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    frame: IAutoMovieRecoverySections.IFrame,
    coordinateMm: number,
    planeToleranceMm: number,
  ): IAutoMovieResult<IAutoMoviePiecewisePlanarCurveSource, IAutoMovieRecoveryError.IAdmission, null> {
    return prepareRecoveryPlanarSection(
      curve,
      frame,
      coordinateMm,
      planeToleranceMm,
    );
  }

  /**
   * Finds interior stationary and curvature events of a planar Bernstein cubic.
   *
   * Parameters are normalized to [0, 1]. Distinct close roots keep their
   * identities.
   */
  export function cubicCriticalParameters(
    controls: IAutoMovieCubicCriticalParameters.IControls,
  ): IAutoMovieCubicCriticalParameters {
    return findRecoveryCubicCriticalParameters(controls);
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
   * Fits tangent-constrained Bernstein pieces of degrees three to five.
   *
   * Source knots guide coverage and held-out samples qualify correspondence in
   * millimetres within work limits. Complete indicates sampled qualification on
   * admitted charts.
   */
  export function approximate(
    curve: IAutoMoviePiecewisePlanarCurveSource,
    options: IAutoMovieCompactCurveApproximation.IOptions,
  ): IAutoMovieCompactCurveApproximation.IResult {
    return approximateRecoveryCompactCurve(curve, options);
  }
}
