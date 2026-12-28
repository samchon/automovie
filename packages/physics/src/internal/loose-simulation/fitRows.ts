import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import { SAME } from "./SAME";

/**
 * Lay as few cubics through computed rows as stay near all of them.
 *
 * A piece takes the values and the rates of its two ends. It is halved while a row between
 * them lies off it. Where two rows have one second with different rates, a piece ends with
 * the first and the next one begins with the second.
 *
 * @param seconds Second of each row, never falling.
 * @param rows Values and then rates of each second.
 * @param near Whether the numbers of a cubic are near those of a row.
 * @param impacts Times of contacts that must remain knots even with a single sample.
 */
export function fitRows(
  seconds: readonly number[],
  rows: readonly Float64Array[],
  near: (found: Float64Array, row: Float64Array) => boolean,
  impacts?: ReadonlySet<number>,
): IFitted {
  const width: number = rows[0].length / 2;
  const times: number[] = [seconds[0]];
  const pieces: Float64Array[] = [];
  const found: Float64Array = new Float64Array(width);
  function lay(from: number, to: number): Float64Array {
    const out: Float64Array = new Float64Array(4 * width);
    for (let k: number = 0; k < width; ++k)
      Cubic.writeCubicPiece(out, 4 * k, seconds[to] - seconds[from], rows[from][k], rows[from][width + k], rows[to][k], rows[to][width + k]);
    return out;
  }
  function checkAt(piece: Float64Array, from: number, at: number): boolean {
    const dt: number = seconds[at]! - seconds[from]!;
    for (let k: number = 0; k < width; ++k)
      found[k] = Cubic.cubicValue(piece, 4 * k, dt);
    return near(found, rows[at]!);
  }
  function holds(piece: Float64Array, from: number, to: number): boolean {
    if (to - from <= 1) return true;
    // Probe the midpoint first so coarse pieces fail in O(1) before sweeping all interior rows.
    const middle: number = (from + to) >> 1;
    if (!checkAt(piece, from, middle)) return false;
    for (let at: number = from + 1; at < to; ++at) {
      if (at === middle) continue;
      if (!checkAt(piece, from, at)) return false;
    }
    return true;
  }
  let first: number = 0;
  for (let row: number = 1; row <= rows.length; ++row) {
    const distinct: boolean = row < rows.length && seconds[row] - seconds[row - 1] > SAME;
    if (distinct && !impacts?.has(seconds[row - 1])) continue;
    // All rows from `first` to the one before belong to one smooth stretch.
    const open: [number, number][] = row - 1 > first ? [[first, row - 1]] : [];
    for (
      let own: [number, number] | undefined = open.pop();
      own;
      own = open.pop()
    ) {
      const [from, to] = own;
      const piece: Float64Array = lay(from, to);
      if (to - from > 1 && !holds(piece, from, to)) {
        const middle: number = Math.floor((from + to) / 2);
        open.push([middle, to], [from, middle]);
        continue;
      }
      times.push(seconds[to]);
      pieces.push(piece);
    }
    // A single contact row serves both ends. Duplicate rows keep their own rates.
    first = distinct ? row - 1 : row;
  }
  return { times: Float64Array.from(times), pieces };
}

/** Cubics between a few of the computed seconds. */
interface IFitted {
  /** Seconds, one more than there are pieces. */
  readonly times: Float64Array;

  /** Four coefficients for each number of each piece. */
  readonly pieces: readonly Float64Array[];
}
