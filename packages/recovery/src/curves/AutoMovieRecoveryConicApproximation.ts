import type {
  AutoMovieVector2Tuple,
  IAutoMovieConicApproximation,
  IAutoMovieCubicCriticalParameters,
  IAutoMovieGhoshConicApproximationBalance,
  IAutoMovieGhoshConicApproximationDisplacement,
  IAutoMoviePlanarCurveSource,
  IAutoMovieRegisteredConicArc,
} from "@automovie/interface";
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
import {
  validateRecoveryConicApproximation,
} from "../internal/conic-approximation/validateRecoveryConicApproximation";

/** Fits positive-weight planar rational quadratics to registered source curves. */
export namespace AutoMovieRecoveryConicApproximation {
  /**
   * Finds critical parameters of four planar Bernstein controls on normalized
   * [0, 1].
   *
   * The returned candidates describe interior stationary, zero-curvature and
   * affine-curvature events. Distinct close roots retain their identities. The
   * caller maps candidates back to its source chart.
   */
  export function cubicCriticalParameters(
    controls: readonly [
      Readonly<AutoMovieVector2Tuple>,
      Readonly<AutoMovieVector2Tuple>,
      Readonly<AutoMovieVector2Tuple>,
      Readonly<AutoMovieVector2Tuple>,
    ],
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
   * Checks the increasing source chart and the requested work policy before
   * sampling.
   *
   * Breaks lie strictly inside the chart. Tolerance is positive in millimetres.
   * Arc and depth limits are at least one, with depth at most 52. The result
   * lists violated conditions in evaluation order.
   */
  export function validate(
    curve: IAutoMoviePlanarCurveSource,
    options: IAutoMovieConicApproximation.IOptions,
  ): string[] {
    return validateRecoveryConicApproximation(curve, options);
  }

  /**
   * Fits tangent-aligned conics using a sampled radial-displacement criterion.
   *
   * Supply deterministic source callbacks and exact left and right endpoint
   * jets at breaks. The solver subdivides around inflections and inadmissible
   * tangent triangles. A compatible near-flat chart can use a line under the
   * sampled tolerance. Complete covers the supplied chart at the sampled
   * criterion, and exhausted work leaves explicit omitted intervals. An invalid
   * chart or work policy, or a callback failure, refuses the call without
   * arcs.
   */
  export function approximateAhn(
    curve: IAutoMoviePlanarCurveSource,
    options: IAutoMovieConicApproximation.IOptions,
  ): IAutoMovieConicApproximation.IResult {
    return approximateRecoveryConicsAhn(curve, options);
  }

  /**
   * Fits bitangent conics using sampled equal signed normal extrema.
   *
   * Supply deterministic source observations and explicit smooth-chart
   * boundaries. The solver brackets weight limits, exchanges measured extrema
   * into the fit and checks independently held-out observations. It can extend
   * to a collinear chart with a line. Complete describes the sampled criterion.
   * Unresolved intervals leave a partial result when some arcs qualify. A
   * callback failure refuses the call without arcs.
   */
  export function approximateGhosh(
    curve: IAutoMoviePlanarCurveSource,
    options: IAutoMovieConicApproximation.IOptions,
  ): IAutoMovieConicApproximation.IResult {
    return approximateRecoveryConicsGhosh(curve, options);
  }

  /**
   * Balances sampled normal displacement extrema within the supplied weight
   * bracket.
   *
   * The returned pair is compactified weight and refined maximum displacement
   * in millimetres. The finite exchange limit bounds peak-refinement rounds. An
   * invalid normal or unresolved exchange returns undefined.
   */
  export function balanceGhoshApproximation(
    sample: IAutoMovieGhoshConicApproximationBalance.Sample,
    domain: readonly [number, number],
    bounds: readonly [number, number],
    maximumExchanges: number,
    roundoffMm: number,
  ): readonly [number, number] | undefined {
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
   * The barycentric point and normal belong to the tangent triangle. The normal
   * coordinates have inverse-millimetre units. Compactified weight rho equal to
   * one selects the limit along the triangle edges. A unique qualified
   * intersection returns signed millimetre displacement. Multiple qualified
   * roots or an invalid intersection return undefined.
   */
  export function displaceGhoshApproximation(
    coordinate: IAutoMovieGhoshConicApproximationDisplacement.ICoordinate,
    rho: number,
  ): number | undefined {
    return displaceRecoveryGhoshApproximation(coordinate, rho);
  }
}
