import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { SPARE } from "../free-flight/SPARE";
import type { ILooseWorkspace } from "./ILooseWorkspace";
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
 * @param near Check a row, its adjacent control errors and the quaternion norm floor.
 * @param impacts Times of contacts that must remain knots even with a single sample.
 */
export function fitRows(
  seconds: readonly number[],
  rows: readonly Float64Array[],
  near: (found: Float64Array, row: Float64Array, error: Float64Array, floor: number) => boolean,
  impacts?: ReadonlySet<number>,
  workspace?: ILooseWorkspace,
): IFitted {
  const width: number = rows[0].length / 2;
  const times: number[] = [seconds[0]];
  const pieces: Float64Array[] = [];
  workspace?.doubles(3 * width);
  let rejected: Float64Array | undefined;
  const found: Float64Array = new Float64Array(width);
  const error: Float64Array = new Float64Array(width);
  const rounding: Float64Array = new Float64Array(width);
  function lay(from: number, to: number): Float64Array {
    workspace?.work.debit("operations");
    if (!rejected) workspace?.doubles(4 * width);
    const out: Float64Array = rejected ?? new Float64Array(4 * width);
    rejected = undefined;
    for (let k: number = 0; k < width; ++k)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(out, 4 * k, seconds[to] - seconds[from], rows[from][k], rows[from][width + k], rows[to][k], rows[to][width + k]);
    return out;
  }
  function checkAt(piece: Float64Array, from: number, at: number, floor: number): boolean {
    workspace?.work.debit("operations");
    const dt: number = seconds[at]! - seconds[from]!;
    const third: number = Math.max(seconds[at] - seconds[at - 1], seconds[at + 1] - seconds[at]) / 3;
    // On either incident interval the two difference controls at this end
    // are d and d +/- h d'/3. The other two belong to the neighbouring row.
    for (let k: number = 0; k < width; ++k) {
      found[k] = AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 4 * k, dt);
      const rate: number = AutoMovieGeometryCubicPieceOperations.cubicRate(piece, 4 * k, dt);
      error[k] = (Math.abs(found[k] - rows[at][k]) + third * Math.abs(rate - rows[at][width + k]) +
        rounding[k]) * (1 + SPARE);
    }
    return near(found, rows[at]!, error, floor);
  }
  function holds(piece: Float64Array, from: number, to: number): boolean {
    if (to - from <= 1) return true;
    const h: number = seconds[to] - seconds[from];
    let floor: number = 0;
    for (let k: number = 0; k < width; ++k) {
      const offset: number = 4 * k;
      const change: number = h * (Math.abs(piece[offset + 1]) +
        h * (Math.abs(piece[offset + 2]) + h * Math.abs(piece[offset + 3])));
      // The absolute polynomial also bounds h times its derivative divided by
      // three. Include both Horner evaluations and the actual far-end residual.
      const scale: number = Math.abs(piece[offset]) + change;
      rounding[k] = 2 * SPARE * scale +
        Math.abs(AutoMovieGeometryCubicPieceOperations.cubicValue(piece, offset, h) - rows[to][k]) +
        h * Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(piece, offset, h) - rows[to][width + k]) / 3;
      if (k >= 3) floor = Math.max(floor, Math.abs(piece[offset]) - change - SPARE * scale);
    }
    // Probe the midpoint first so coarse pieces fail in O(1) before sweeping all interior rows.
    const middle: number = (from + to) >> 1;
    if (!checkAt(piece, from, middle, floor)) return false;
    for (let at: number = from + 1; at < to; ++at) {
      if (at === middle) continue;
      if (!checkAt(piece, from, at, floor)) return false;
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
        rejected = piece;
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
