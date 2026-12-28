import type {
  AutoMovieVector2Tuple,
  IAutoMovieCubicCriticalParameters,
  IAutoMovieCurveDomain,
  IAutoMoviePiecewisePlanarCurveSource,
  IAutoMoviePlanarCurveSource,
  IAutoMovieRegisteredConicArc,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieConicApproximation,
  IAutoMovieGhoshConicApproximationBalance,
  IAutoMovieGhoshConicApproximationDisplacement,
  IAutoMovieRecoveryCurveBundle,
  IAutoMovieRecoveryError,
  IAutoMovieRecoverySections,
} from "../internal/contracts";

import {
  approximateRecoveryConicsAhn,
} from "../internal/conic-approximation/approximateRecoveryConicsAhn";
import {
  approximateRecoveryConicsGhosh,
} from "../internal/conic-approximation/approximateRecoveryConicsGhosh";
import {
  balanceRecoveryGhoshApproximation,
} from "../internal/conic-approximation/balanceRecoveryGhoshApproximation";
import {
  crossRecoveryConicDirections,
} from "../internal/conic-approximation/crossRecoveryConicDirections";
import {
  displaceRecoveryGhoshApproximation,
} from "../internal/conic-approximation/displaceRecoveryGhoshApproximation";
import {
  evaluateRecoveryConic,
} from "../internal/conic-approximation/evaluateRecoveryConic";
import {
  findRecoveryCubicCriticalParameters,
} from "../internal/conic-approximation/findRecoveryCubicCriticalParameters";
import {
  measureRecoveryConicDistance,
} from "../internal/conic-approximation/measureRecoveryConicDistance";
import { prepareRecoveryPlanarSection } from "../internal/conic-approximation/prepareRecoveryPlanarSection";
import {
  validateRecoveryConicApproximation,
} from "../internal/conic-approximation/validateRecoveryConicApproximation";

/**
 * Fits positive-weight planar rational quadratics to registered source curves.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryConicApproximation {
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
   * polyline fit error and subsequent conic error are independent.
   *
   * @param curve Connected millimetre Bernstein or Hermite contour.
   * @param frame Right-handed frame with a millimetre origin. `n` gives the
   *   plane, `u` the first axis in it and `v` the side of the second. Their
   *   lengths are not read, so a frame saved with few digits serves as well.
   * @param coordinateMm Signed station displacement along the frame normal.
   * @param planeToleranceMm Maximum absolute normal offset of a Bernstein
   *   control from the requested plane, in millimetres. Zero requires an
   *   exact match in the working coordinates.
   * @returns A source for approximateAhn, approximateGhosh or compact
   *   approximation. Invalid geometry returns located admission findings.
   *   A query outside the saved phase interval throws a RangeError.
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
   * Evaluates saved positive-weight rational Bernstein controls in the
   * millimetre plane. Supply a normalized parameter in [0, 1]. The two endpoint
   * weights are one.
   */
  export function evaluate(
    arc: IAutoMovieRegisteredConicArc,
    u: number,
  ): Readonly<AutoMovieVector2Tuple> {
    return evaluateRecoveryConic(arc, u);
  }

  /**
   * Returns Euclidean distance in millimetres between two points in the same
   * planar frame.
   */
  export function distance(
    a: Readonly<AutoMovieVector2Tuple>,
    b: Readonly<AutoMovieVector2Tuple>,
  ): number {
    return measureRecoveryConicDistance(a, b);
  }

  /**
   * Returns the signed determinant of two planar vectors. Positive sign records
   * a counter-clockwise turn from the first vector to the second.
   */
  export function cross(
    a: Readonly<AutoMovieVector2Tuple>,
    b: Readonly<AutoMovieVector2Tuple>,
  ): number {
    return crossRecoveryConicDirections(a, b);
  }

  /**
   * Checks the source chart and work policy before sampling.
   *
   * Breaks must be strictly interior and tolerance positive in millimetres. Arc
   * and depth limits start at one, with depth capped at 52. Reports violations
   * in evaluation order.
   */
  export function validate(
    curve: IAutoMoviePlanarCurveSource,
    options: IAutoMovieConicApproximation.IOptions,
  ): string[] {
    return validateRecoveryConicApproximation(curve, options);
  }

  /**
   * Fits tangent-aligned conics by sampled radial displacement.
   *
   * Provide deterministic callbacks and both endpoint jets at breaks. May use a
   * line for a qualifying near-flat chart. Complete covers the sampled
   * criterion, while exhaustion records omitted intervals. An invalid chart or
   * callback failure returns no arcs, and an option without a meaning is assumed
   * and named in a warning.
   */
  export function approximateAhn(
    curve: IAutoMoviePlanarCurveSource,
    options: IAutoMovieConicApproximation.IOptions,
  ): IAutoMovieConicApproximation.IResult {
    return approximateRecoveryConicsAhn(curve, options);
  }

  /**
   * Fits bitangent conics by balancing sampled signed normal extrema.
   *
   * Use deterministic observations with explicit smooth-chart boundaries.
   * Qualifies held-out samples and may use a line on a collinear chart.
   * Qualified arcs survive undecided intervals in a `partial` result. Callback
   * failure returns no arcs, and an option without a meaning is assumed and named
   * in a warning.
   */
  export function approximateGhosh(
    curve: IAutoMoviePlanarCurveSource,
    options: IAutoMovieConicApproximation.IOptions,
  ): IAutoMovieConicApproximation.IResult {
    return approximateRecoveryConicsGhosh(curve, options);
  }

  /**
   * Balances sampled normal displacement extrema within the weight bracket.
   *
   * The exchange limit bounds peak refinement. Displacement uses millimetres.
   * An invalid normal or undecided exchange returns `undefined` .
   */
  export function balanceGhoshApproximation(
    sample: IAutoMovieGhoshConicApproximationBalance.Sample,
    domain: IAutoMovieCurveDomain,
    bounds: IAutoMovieGhoshConicApproximationBalance.IWeightBracket,
    maximumExchanges: number,
    roundoffMm: number,
  ): IAutoMovieGhoshConicApproximationBalance.IValue | undefined {
    return balanceRecoveryGhoshApproximation(
      sample,
      domain,
      bounds,
      maximumExchanges,
      roundoffMm,
    );
  }

  /**
   * Measures a unique normal intersection with a compactified bitangent conic.
   *
   * Use tangent-triangle coordinates and inverse-millimetre normal components.
   * Weight one selects the edge limit. A unique qualified root returns signed
   * millimetres. Invalid or multiple roots return `undefined` .
   */
  export function displaceGhoshApproximation(
    coordinate: IAutoMovieGhoshConicApproximationDisplacement.ICoordinate,
    rho: number,
  ): number | undefined {
    return displaceRecoveryGhoshApproximation(coordinate, rho);
  }
}
