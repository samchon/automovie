import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Read a single uninterrupted constant linear velocity covering `[start, end]`,
 * or `null` if the piece accelerates, ends before `end`, or jumps at `end` (e.g. a terminal step).
 */
export function readConstantVelocity(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
): { readonly vx: number; readonly vy: number; readonly vz: number } | null {
  if (curve.width !== 3) return null;
  const located = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, start, "right", curve.repeats?.count);
  if (located.outside) {
    // Only constant over [start, end] if strictly before the first knot or at/past the final knot.
    if (start < curve.times[0]!) return end < curve.times[0]! ? { vx: 0, vy: 0, vz: 0 } : null;
    return { vx: 0, vy: 0, vz: 0 };
  }
  const { piece, pass } = located;
  const pieceEnd: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(curve.times, piece + 1, pass);
  if (pieceEnd < end) return null;
  const { coefficients } = curve;
  for (let axis: number = 0; axis < 3; ++axis) {
    const base: number = 4 * (3 * piece + axis);
    if (coefficients[base + 2] !== 0 || coefficients[base + 3] !== 0) return null;
  }
  const vx: number = coefficients[4 * (3 * piece) + 1]!;
  const vy: number = coefficients[4 * (3 * piece + 1) + 1]!;
  const vz: number = coefficients[4 * (3 * piece + 2) + 1]!;
  if (end === pieceEnd) {
    // Reject a discontinuous terminal, knot, or repeat-seam jump right at `end` by comparing
    // the left and right limits directly (exact at any nonzero `start`).
    const leftEnd: Float64Array = new Float64Array(3);
    const rightEnd: Float64Array = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, end, "left", leftEnd);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, end, "right", rightEnd);
    if (
      leftEnd[0] !== rightEnd[0] ||
      leftEnd[1] !== rightEnd[1] ||
      leftEnd[2] !== rightEnd[2]
    )
      return null;
  }
  return { vx, vy, vz };
}
