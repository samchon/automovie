import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { IFlightPass } from "./IFlightPass";
import { addPolynomials } from "./addPolynomials";
import { findRoots } from "./findRoots";
import { multiplyPolynomials } from "./multiplyPolynomials";
import { valuePolynomial } from "./valuePolynomial";

/**
 * List the seconds between which two moving places only near each other or only part.
 *
 * Between two knots of either curve their difference is a cubic, so its square turns only
 * at the roots of a polynomial. The knots and both ends stand in the list too.
 *
 * @returns In rising order of the seconds.
 */
export function listPasses(
  a: IAutoMovieStagedCurve,
  b: IAutoMovieStagedCurve,
  from: number,
  to: number,
): readonly IFlightPass[] {
  const knots: readonly number[] = [...new Set([from, ...listFrameSeconds(a), ...listFrameSeconds(b), to])].filter((
    second,
  ) => second >= from && second <= to).sort(
    (x, y) => x - y,
  );
  const read = (second: number, side: "left" | "right"): Float64Array => {
    const out: Float64Array = new Float64Array(12);
    for (const [index, curve] of [a, b].entries())
      Cubic.readStagedCurve(curve, second, side, out, out.subarray(6), 3 * index);
    return Float64Array.from(
      { length: 6 },
      (_, k) => out[k < 3 ? k : k + 3] - out[k < 3 ? k + 3 : k + 6],
    );
  };
  const passes: IFlightPass[] = [];
  for (let index: number = 0; index + 1 < knots.length; ++index) {
    const length: number = knots[index + 1] - knots[index];
    const [first, last]: [Float64Array, Float64Array] = [
      read(knots[index], "right"),
      read(knots[index + 1], "left"),
    ];
    const piece: Float64Array = new Float64Array(12);
    let square: number[] = [0];
    for (let axis: number = 0; axis < 3; ++axis) {
      Cubic.writeCubicPiece(
        piece,
        4 * axis,
        length,
        first[axis],
        first[3 + axis],
        last[axis],
        last[3 + axis],
      );
      const own: readonly number[] = [
        ...piece.subarray(4 * axis, 4 * axis + 4),
      ];
      square = addPolynomials(square, multiplyPolynomials(own, own), 1);
    }
    for (
      const second of
      [0, ...findRoots(square.slice(1).map((value, order) => (order + 1) * value), 0, length), length]
    )
      passes.push({
        second: second === length ? knots[index + 1] : knots[index] + second,
        distance: Math.sqrt(Math.max(0, valuePolynomial(square, second))),
        offset: [Cubic.cubicValue(piece, 0, second), Cubic.cubicValue(piece, 4, second), Cubic.cubicValue(piece, 8, second)],
      });
  }
  return passes;
}
