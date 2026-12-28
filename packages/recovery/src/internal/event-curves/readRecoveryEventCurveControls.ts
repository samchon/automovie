import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryBernsteinSubdivision64,
} from "@automovie/geometry";
import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryEventCurvePiece } from "../contracts";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { readRecoveryFullParentControls } from "./readRecoveryFullParentControls";

/**
 * Derive oriented occurrence controls directly from their sole native curve.
 *
 * Both end controls are the values of the native curve at the ends of the
 * interval, so two occurrences that meet at one parameter share one exact point,
 * whatever the rest of their intervals. The inner controls come from the
 * restriction of the native curve.
 */
export function readRecoveryEventCurveControls(
  piece: IAutoMovieRecoveryEventCurvePiece,
): AutoMovieCubicBezierControls3 {
  const parent: AutoMovieCubicBezierControls3 = readRecoveryFullParentControls(
    piece.source,
  );
  const start: number = piece.source.start,
    end: number = piece.source.end;
  if (
    start < 0 ||
    start > 1 ||
    end < 0 ||
    end > 1 ||
    start === end ||
    piece.width <= 0
  )
    throw new RecoveryRefusal(
      "invalid-input",
      "An occurrence requires a positive chart width and nonempty oriented normalized native interval",
    );
  const low: number = Math.min(start, end),
    high: number = Math.max(start, end);
  if (low === 0 && high === 1)
    return start < end ? parent : [parent[3], parent[2], parent[1], parent[0]];
  const net: AutoMovieBernsteinPolynomial64 = parent.map(
    (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => [...p],
  );
  const restricted: AutoMovieBernsteinPolynomial64 =
    AutoMovieGeometryBernsteinSubdivision64.restrict(net, low, high);
  if (restricted.length !== 4)
    throw new RecoveryRefusal(
      "internal",
      "Cubic restriction changed coefficient cardinality",
    );
  return [
    AutoMovieGeometryBernsteinAlgebra64.value(net, start),
    start < end ? restricted[1]! : restricted[2]!,
    start < end ? restricted[2]! : restricted[1]!,
    AutoMovieGeometryBernsteinAlgebra64.value(net, end),
  ];
}
