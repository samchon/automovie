import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { listFrameSeconds } from "../influence/listFrameSeconds";
import { addPolynomials } from "./addPolynomials";
import { findRoots } from "./findRoots";
import { multiplyPolynomials } from "./multiplyPolynomials";
import { valuePolynomial } from "./valuePolynomial";

/**
 * Find how near two moving places come to each other.
 *
 * Between two knots of either curve their difference is a cubic, so its square turns only
 * at the roots of a polynomial.
 *
 * @returns Metres.
 */
export function findNearestPass(a: IAutoMovieStagedCurve, b: IAutoMovieStagedCurve, from: number, to: number): number {
  const knots: readonly number[] = [...new Set([from, ...listFrameSeconds(a), ...listFrameSeconds(b), to])].filter((second) => second >= from && second <= to).sort((x, y) => x - y);
  let least: number = Infinity;
  const read = (second: number, side: "left" | "right"): Float64Array => {
    const out: Float64Array = new Float64Array(12);
    for (const [index, curve] of [a, b].entries()) Cubic.readStagedCurve(curve, second, side, out, out.subarray(6), 3 * index);
    return Float64Array.from({ length: 6 }, (_, k) => out[k < 3 ? k : k + 3] - out[k < 3 ? k + 3 : k + 6]);
  };
  for (let index: number = 0; index + 1 < knots.length; ++index) {
    const length: number = knots[index + 1] - knots[index];
    const [first, last]: [Float64Array, Float64Array] = [read(knots[index], "right"), read(knots[index + 1], "left")];
    const piece: Float64Array = new Float64Array(12);
    let square: number[] = [0];
    for (let axis: number = 0; axis < 3; ++axis) {
      Cubic.writeCubicPiece(piece, 4 * axis, length, first[axis], first[3 + axis], last[axis], last[3 + axis]);
      const own: readonly number[] = [...piece.subarray(4 * axis, 4 * axis + 4)];
      square = addPolynomials(square, multiplyPolynomials(own, own), 1);
    }
    for (const second of [0, length, ...findRoots(square.slice(1).map((value, order) => (order + 1) * value), 0, length)])
      least = Math.min(least, Math.sqrt(Math.max(0, valuePolynomial(square, second))));
  }
  return least;
}
