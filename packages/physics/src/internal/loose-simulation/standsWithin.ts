import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { checkCurvePieces } from "./checkCurvePieces";

/**
 * Whether a curve or a movement keeps one value between two seconds.
 *
 * A jump may hide the start of the next piece. Check its coefficients directly.
 * @param endSide Include the next value at the end when testing a closed interval.
 */
export function standsWithin(
  source: IAutoMovieStagedCurve | AutoMoviePhysicsInfluencePreparing.IMove | null,
  start: number,
  end: number,
  endSide: "left" | "right" = "left",
): boolean {
  if (!source) return true;
  if ("place" in source)
    return standsWithin(source.place, start, end, endSide) &&
    standsWithin(source.attitude, start, end, endSide);
  const first: Float64Array = new Float64Array(source.width);
  const next: Float64Array = new Float64Array(source.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(source, start, "right", first);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(source, end, endSide, next);
  if (!next.every((value, k) => value === first[k])) return false;
  const { coefficients, width, repeats } = source;
  return checkCurvePieces(source, start, end, (piece, _from, _to, low, high) => {
    for (let k = 0; k < width; ++k) {
      const base = 4 * (width * piece + k);
      const rise = repeats?.rise[k] ?? 0;
      if (coefficients[base + 1] !== 0 || coefficients[base + 2] !== 0 || coefficients[base + 3] !== 0 ||
        coefficients[base]! + low * rise !== first[k] || coefficients[base]! + high * rise !== first[k])
        return false;
    }
    return true;
  });
}
