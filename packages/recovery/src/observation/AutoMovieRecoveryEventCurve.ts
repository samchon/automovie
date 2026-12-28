import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurveCoefficients,
  IAutoMovieRecoveryEventCurvePiece,
  IAutoMovieRecoveryEventCurveSource,
} from "../internal/contracts";

import {
  computeRecoveryEventCurveKnots,
} from "../internal/event-curves/computeRecoveryEventCurveKnots";
import {
  concatenateRecoveryEventCurves,
} from "../internal/event-curves/concatenateRecoveryEventCurves";
import {
  createRecoveryEventCurve,
} from "../internal/event-curves/createRecoveryEventCurve";
import {
  createRecoveryEventLine,
} from "../internal/event-curves/createRecoveryEventLine";
import {
  evaluateRecoveryEventCurve,
} from "../internal/event-curves/evaluateRecoveryEventCurve";
import { prepareRecoveryEventCurve } from "../internal/event-curves/prepareRecoveryEventCurve";
import {
  readRecoveryEventCurveControls,
} from "../internal/event-curves/readRecoveryEventCurveControls";
import {
  readRecoveryEventEndpointAuthority,
} from "../internal/event-curves/readRecoveryEventEndpointAuthority";
import {
  readRecoveryFullParentControls,
} from "../internal/event-curves/readRecoveryFullParentControls";
import {
  restrictRecoveryEventCurve,
} from "../internal/event-curves/restrictRecoveryEventCurve";
import {
  restrictRecoveryEventCurvePiece,
} from "../internal/event-curves/restrictRecoveryEventCurvePiece";
import {
  reverseRecoveryEventCurve,
} from "../internal/event-curves/reverseRecoveryEventCurve";
import {
  rotateRecoveryEventCurveAtKnot,
} from "../internal/event-curves/rotateRecoveryEventCurveAtKnot";
import { sameRecoveryCurvePoint } from "../internal/event-curves/sameRecoveryCurvePoint";

/**
 * Named cubic occurrences retain native coefficient owners and oriented
 * parameter intervals. Millimetre coefficients remain independent of source
 * topology and material correspondence.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryEventCurve {
  /**
   * Return four millimetre Bernstein controls for the occurrence's oriented
   * interval of its native cubic. The end controls are the values of the native
   * cubic at the ends of the interval. The source must retain one admitted
   * native cubic.
   */
  export function controls(
    piece: IAutoMovieRecoveryEventCurvePiece,
  ): AutoMovieCubicBezierControls3 {
    return readRecoveryEventCurveControls(piece);
  }

  /**
   * Read the sole native Bernstein control net of a supplied millimetre event
   * occurrence. Require one span and one positive original phase width. Use a
   * basis conversion upstream for Hermite input.
   */
  export function fullparentControls(
    source: IAutoMovieRecoveryEventCurveSource,
  ): AutoMovieCubicBezierControls3 {
    return readRecoveryFullParentControls(source);
  }

  /**
   * Compare three millimetre coefficient components exactly. Opposite signed
   * zeros are equal, so a stored zero can share either representation.
   */
  export function same(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): boolean {
    return sameRecoveryCurvePoint(a, b);
  }

  /**
   * Admit one named Bernstein path in millimetres and preserve original span
   * authorities and widths. By default use the curve's name as authority.
   * Adjacent spans and a closed seam must meet exactly. Keep borrowed native
   * controls unchanged while using the returned arc.
   */
  export function fromCurve(
    curve: IAutoMovieRecoveryEventCurveCoefficients,
    authority: string = undefined!,
  ): IAutoMovieRecoveryEventCurveArc {
    return createRecoveryEventCurve(curve, authority);
  }

  /**
   * Return an owned normalized partition from zero to one. Copy a valid
   * supplied canonical partition. Otherwise normalize positive piece widths.
   * Invalid or collapsed partitions throw.
   */
  export function knots(arc: IAutoMovieRecoveryEventCurveArc): number[] {
    return computeRecoveryEventCurveKnots(arc);
  }

  /**
   * Resolve the chosen oriented occurrence endpoint to its exact native P0 or
   * P3 identity. A valid interior endpoint returns null. Invalid endpoint
   * phase, missing identity or a mismatch with the original coefficient
   * throws.
   */
  export function endpointAuthority(
    piece: IAutoMovieRecoveryEventCurvePiece,
    endpoint: 0 | 1,
  ): string | null {
    return readRecoveryEventEndpointAuthority(piece, endpoint);
  }

  /**
   * Restrict a path to an increasing interval within its normalized chart. The
   * returned open portion preserves each oriented native source and its
   * restricted native interval. Empty or invalid requests throw.
   */
  export function portion(
    arc: IAutoMovieRecoveryEventCurveArc,
    a: number,
    b: number,
  ): IAutoMovieRecoveryEventCurveArc {
    return restrictRecoveryEventCurve(arc, a, b);
  }

  /**
   * Reverse path order and the orientation of every native occurrence. Retain
   * the arc's identity and closure. A retained canonical partition is reflected
   * into the new chart and must remain strictly increasing.
   */
  export function reverse(
    arc: IAutoMovieRecoveryEventCurveArc,
  ): IAutoMovieRecoveryEventCurveArc {
    return reverseRecoveryEventCurve(arc);
  }

  /**
   * Read one native-span occurrence for a nonempty interval of an arc's
   * normalized chart. A request crossing a native knot throws. The returned
   * piece keeps its oriented original interval.
   */
  export function piece(
    arc: IAutoMovieRecoveryEventCurveArc,
    a: number,
    b: number,
  ): IAutoMovieRecoveryEventCurvePiece {
    return restrictRecoveryEventCurvePiece(arc, a, b);
  }

  /**
   * With no phase, retain a snapshot of the normalized chart and the oriented
   * cubic control points for repeated evaluation in millimetres. At a shared
   * knot the earlier piece supplies the value. Out-of-range phases throw.
   */
  export function evaluate(
    arc: IAutoMovieRecoveryEventCurveArc,
  ): (phase: number) => Readonly<AutoMovieVector3Tuple>;
  /**
   * Evaluate the arc at one normalized phase from zero to one. Return a
   * position in millimetres, including exact supplied endpoints at chart
   * boundaries. An out-of-range phase throws.
   */
  export function evaluate(
    arc: IAutoMovieRecoveryEventCurveArc,
    t: number,
  ): Readonly<AutoMovieVector3Tuple>;
  export function evaluate(
    arc: IAutoMovieRecoveryEventCurveArc,
    t?: number,
  ): Readonly<AutoMovieVector3Tuple> | ((phase: number) => Readonly<AutoMovieVector3Tuple>) {
    return t === undefined ? prepareRecoveryEventCurve(arc) : evaluateRecoveryEventCurve(arc, t);
  }

  /**
   * Join nonempty arcs under the requested name in input order. Neighboring
   * pieces must meet at exactly equal physical endpoints. The result is an open
   * composite whose original native occurrences remain available.
   */
  export function concatenate(
    arcs: readonly IAutoMovieRecoveryEventCurveArc[],
    id: string,
  ): IAutoMovieRecoveryEventCurveArc {
    return concatenateRecoveryEventCurves(arcs, id);
  }

  /**
   * Create one named straight millimetre cubic between two explicit points. Its
   * phase width is their positive Euclidean separation. Equal points throw.
   */
  export function line(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
    id: string,
  ): IAutoMovieRecoveryEventCurveArc {
    return createRecoveryEventLine(a, b, id);
  }

  /**
   * Move a closed path's normalized phase origin to an existing knot. Retain
   * its original native coefficients and authorities. An open path or invalid
   * knot index throws.
   */
  export function rotateAtKnot(
    arc: IAutoMovieRecoveryEventCurveArc,
    index: number,
  ): IAutoMovieRecoveryEventCurveArc {
    return rotateRecoveryEventCurveAtKnot(arc, index);
  }
}
