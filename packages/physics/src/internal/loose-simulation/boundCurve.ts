import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { checkCurvePieces } from "./checkCurvePieces";

/** Read the least and the greatest value of a curve of one number between two seconds. */
export function boundCurve(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
): readonly [number, number] {
  const rise: number = curve.repeats?.rise[0] ?? 0;
  const value: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, start, "right", value);
  const initial: number = value[0]!;
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, end, "left", value);
  let low: number = Math.min(initial, value[0]!);
  let high: number = Math.max(initial, value[0]!);
  checkCurvePieces(curve, start, end, (piece, from, to, first, last) => {
    const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(curve.coefficients, 4 * piece, from, to);
    low = Math.min(low, least + rise * (rise < 0 ? last : first));
    high = Math.max(high, greatest + rise * (rise < 0 ? first : last));
    return true;
  });
  return [low, high];
}
