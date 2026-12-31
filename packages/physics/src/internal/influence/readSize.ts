import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Read a number over time, 1 where none is stated.
 *
 * @param side Which value counts where it jumps: the one before it or the one after it.
 */
export function readSize(
  curve: IAutoMovieStagedCurve | null,
  second: number,
  side: "left" | "right" = "right",
): number {
  if (!curve) return 1;
  const value: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value);
  return value[0];
}
