import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Read a number over time, 1 where none is stated. */
export function readSize(
  curve: IAutoMovieStagedCurve | null,
  second: number,
): number {
  if (!curve) return 1;
  const value: Float64Array = new Float64Array(1);
  Cubic.readStagedCurve(curve, second, "right", value);
  return value[0];
}
