import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Read the least and the greatest value of a curve of one number between two seconds. */
export function boundCurve(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
): readonly [number, number] {
  const { times, coefficients, repeats } = curve;
  const value: Float64Array = new Float64Array(1);
  const found: number[] = [];
  for (const [second, side] of [
    [start, "right"],
    [end, "left"],
  ] as const) {
    Cubic.readStagedCurve(curve, second, side, value);
    found.push(value[0]);
  }
  for (let pass: number = 0; pass < (repeats?.count ?? 1); ++pass)
    for (let piece: number = 0; piece + 1 < times.length; ++piece) {
      const [from, to]: readonly number[] = [piece, piece + 1].map((knot) =>
        Cubic.curveKnotSecond(times, knot, pass),
      );
      if (to <= start || from >= end) continue;
      const { least, greatest } = Cubic.cubicRange(
        coefficients,
        4 * piece,
        Math.max(start, from) - from,
        Math.min(end, to) - from,
      );
      const rise: number = pass * (repeats?.rise[0] ?? 0);
      found.push(least + rise, greatest + rise);
    }
  return [Math.min(...found), Math.max(...found)];
}
