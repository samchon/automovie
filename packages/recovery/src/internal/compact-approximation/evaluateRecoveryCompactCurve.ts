import { AutoMovieGeometryBernsteinAlgebra64 } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieRegisteredPlanarCurvePiece,
} from "@automovie/interface";

/** Evaluates one saved planar piece at its normalized parameter in [0, 1]. */
export function evaluateRecoveryCompactCurve(
  piece: IAutoMovieRegisteredPlanarCurvePiece,
  u: number,
): Readonly<AutoMovieVector2Tuple> {
  return [
    AutoMovieGeometryBernsteinAlgebra64.scalar(
      piece.controls.map((p: Readonly<AutoMovieVector2Tuple>): number => p[0]),
      u,
    ),
    AutoMovieGeometryBernsteinAlgebra64.scalar(
      piece.controls.map((p: Readonly<AutoMovieVector2Tuple>): number => p[1]),
      u,
    ),
  ];
}
