import { AutoMovieCoreBernsteinAlgebra64 } from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieRegisteredPlanarCurvePiece,
} from "@automovie/interface";

import { evaluateRecoveryConic } from "../conic-approximation/evaluateRecoveryConic";

/** Evaluates one saved planar piece at its normalized parameter in [0, 1]. */
export function evaluateRecoveryCompactCurve(
  piece: IAutoMovieRegisteredPlanarCurvePiece,
  u: number,
): Readonly<AutoMovieVector2Tuple> {
  if (piece.kind === "conic") return evaluateRecoveryConic(piece, u);
  return [
    AutoMovieCoreBernsteinAlgebra64.scalar(
      piece.controls.map((p: Readonly<AutoMovieVector2Tuple>): number => p[0]),
      u,
    ),
    AutoMovieCoreBernsteinAlgebra64.scalar(
      piece.controls.map((p: Readonly<AutoMovieVector2Tuple>): number => p[1]),
      u,
    ),
  ];
}
