import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFlightBody } from "./IFlightBody";

/**
 * Prepare the mass of a body as a function of the second.
 *
 * Between two entries each number is the cubic through both, with the rate of the parabola
 * through its neighbours. Before the first and behind the last entry the shape stays.
 */
export function prepareFlightBody(
  { shape }: Pick<AutoMoviePhysicsFlight.IBody, "shape">,
): IFlightBody {
  const rows: readonly Float64Array[] = shape.map(
    ({ centre, inertia, inner }) =>
      Float64Array.of(
        centre.x,
        centre.y,
        centre.z,
        ...inertia,
        inner.x,
        inner.y,
        inner.z,
      ),
  );
  const last: number = shape.length - 1;
  const slope = (piece: number, k: number): number => (rows[piece +
    1][k] -
    rows[piece][k]) /
    (shape[piece +
    1].second -
    shape[piece].second);
  const rate = (entry: number, k: number): number => {
    if (last === 0) return 0;
    if (entry === 0) return slope(0, k);
    if (entry === last) return slope(last - 1, k);
    const [before, after]: [number, number] = [
      shape[entry].second - shape[entry - 1].second,
      shape[entry + 1].second - shape[entry].second,
    ];
    return (slope(entry - 1, k) * after +
      slope(entry, k) * before) /
      (before +
      after);
  };
  const pieces: readonly Float64Array[] = shape.slice(1).map((
    { second },
    piece,
  ) => {
    const out: Float64Array = new Float64Array(48);
    for (let k: number = 0; k < 12; ++k)
      Cubic.writeCubicPiece(out, 4 * k, second - shape[piece].second, rows[piece][k], rate(piece, k), rows[piece + 1][k], rate(piece + 1, k));
    return out;
  });
  const still = (row: Float64Array, out: Float64Array): void => {
    out.set(row.subarray(0, 3), 0);
    out.fill(0, 3, 6);
    out.set(row.subarray(3), 6);
  };
  const times: Float64Array = Float64Array.from(shape, ({ second }) => second);
  const firm: boolean = last === 0 &&
    rows[0].subarray(9).every((value) => value === 0);
  function pieceAt(second: number): number {
    let lo: number = 1;
    let hi: number = last;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (times[mid]! > second) hi = mid;
      else lo = mid + 1;
    }
    return lo - 1;
  }
  return {
    firm,
    stands: () => firm,
    centreSpeed: (from, to): number => {
      if (!last || to <= times[0]! || from >= times[last]!) return 0;
      let fastest: number = 0;
      for (let i = pieceAt(from); i < last && times[i]! < to; ++i) {
        // The Bernstein hull bounds the whole piece, including any interior
        // extremum of its quadratic velocity. Outside the table it is still.
        const seconds = times[i + 1]! - times[i]!;
        let square: number = 0;
        for (let axis = 0; axis < 3; ++axis) {
          const rate = Cubic.cubicHullBounds(pieces[i]!, 4 * axis, seconds).maxAbsRate;
          square += rate * rate;
        }
        fastest = Math.max(fastest, square);
      }
      return Math.sqrt(fastest);
    },
    read: (second, out): void => {
      if (last === 0 || second <= times[0]!) return still(rows[0]!, out);
      if (second >= times[last]!) return still(rows[last]!, out);
      const piece = pieceAt(second);
      const seconds: number = second - times[piece]!;
      const coeffs: Float64Array = pieces[piece]!;
      for (let k: number = 0; k < 12; ++k) {
        out[k < 3 ? k : k + 3] = Cubic.cubicValue(coeffs, 4 * k, seconds);
        if (k < 3) out[k + 3] = Cubic.cubicRate(coeffs, 4 * k, seconds);
      }
    },
  };
}
