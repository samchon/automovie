import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";

import type { IForceFit } from "./IForceFit";
import { findCrossing } from "./findCrossing";

/** Seconds between two readings for a rate: about the cube root of rounding. */
const STEP: number = 1 / 8192;

/** Shortest piece, seconds. A force that is not a cubic within it jumps. */
const SHORTEST: number = 1 / 1_048_576;

/** Greatest number of pieces: a minute at a thousand pieces a second. */
const MOST: number = 65_536;

/**
 * Write forces over time as cubics that miss them by no more than stated.
 *
 * A cubic has the values and the rates of its two ends. It is compared at a quarter, the
 * middle and three quarters, and halved while it misses. Where one of the signs changes, a
 * force bends, and the piece is split exactly there.
 *
 * @param read Write the forces at a second, `width` numbers in groups of three.
 * @param knots Rising seconds at which something may jump, with both ends.
 * @param limits Greatest error of each group of three.
 */
export function fitForces(
  read: (second: number, out: Float64Array) => void,
  width: number,
  knots: readonly number[],
  signs: readonly ((second: number) => number)[],
  limits: readonly number[],
): IForceFit | IForceFit.IFault {
  const times: number[] = [knots[0]];
  const coefficients: Float64Array[] = [];
  const at = (second: number): Float64Array => {
    const out: Float64Array = new Float64Array(width);
    read(second, out);
    return out;
  };
  /** The rate at an end from two distances inward, whose first errors cancel. */
  const rate = (second: number, inward: number, value: Float64Array): Float64Array => {
    const [near, far]: [number, number] = [second + inward - second, second + 2 * inward - second];
    const [one, two]: [Float64Array, Float64Array] = [at(second + near), at(second + far)];
    return value.map((own, k) => (((one[k] - own) * far) / near - ((two[k] - own) * near) / far) / (far - near));
  };

  const open: [number, number][] = knots.slice(1).map((end, piece): [number, number] => [knots[piece], end]).reverse();
  for (;;) {
    const piece: [number, number] | undefined = open.pop();
    if (!piece) return { times, coefficients };
    const [start, end] = piece;
    const last: number = Math3.adjacentFloat64(end, false);
    const length: number = end - start;
    const marks: readonly number[] = [start, start + length / 4, start + length / 2, start + (3 * length) / 4, last];

    let split: number | null = null;
    if (length > 2 * SHORTEST)
      for (const sign of signs) {
        const values: readonly boolean[] = marks.map((second) => sign(second) > 0);
        const change: number = values.findIndex((value, k) => k > 0 && value !== values[0]);
        if (change < 0) continue;
        const cross: number = findCrossing((second) => sign(second) > 0 === values[change], marks[change - 1], marks[change]);
        if (cross - start > SHORTEST && end - cross > SHORTEST) split = split === null ? cross : Math.min(split, cross);
      }
    if (split !== null) {
      open.push([split, end], [start, split]);
      continue;
    }

    const [from, to]: [Float64Array, Float64Array] = [at(start), at(last)];
    const step: number = Math.min(STEP, length / 4);
    const [leave, enter]: [Float64Array, Float64Array] = [rate(start, step, from), rate(last, -step, to)];
    const written: Float64Array = new Float64Array(4 * width);
    for (let k: number = 0; k < width; ++k) Cubic.writeCubicPiece(written, 4 * k, length, from[k], leave[k], to[k], enter[k]);
    let error: number = 0;
    for (const second of marks.slice(1, 4)) {
      const actual: Float64Array = at(second);
      for (let group: number = 0; 3 * group < width; ++group) {
        let sum: number = 0;
        for (let k: number = 3 * group; k < 3 * group + 3; ++k) sum += (Cubic.cubicValue(written, 4 * k, second - start) - actual[k]) ** 2;
        if (sum > 0) error = Math.max(error, Math.sqrt(sum) / limits[group]);
      }
    }
    if (error <= 1) {
      times.push(end);
      coefficients.push(written);
      if (coefficients.length > MOST) return { kind: "budget", second: end, error };
    } else if (length < 2 * SHORTEST) return { kind: "undecided", second: start, error };
    else open.push([start + length / 2, end], [start, start + length / 2]);
  }
}
