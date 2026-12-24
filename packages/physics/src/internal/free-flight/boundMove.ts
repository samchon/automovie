import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { addPolynomials } from "./addPolynomials";
import { findRoots } from "./findRoots";
import { multiplyPolynomials } from "./multiplyPolynomials";
import { valuePolynomial } from "./valuePolynomial";

/**
 * Bound how a frame moves between two seconds of its stored curves.
 *
 * The greatest rate of each number of a cubic is known from its turns. The turning speed is
 * at most twice the rate of the quaternion over its length, whose least value is found in
 * the same way, since a cubic does not keep it at 1.
 *
 * @returns Metres and radians that it moves and turns at most, its greatest speed and
 *   acceleration, and its greatest turning speed and acceleration.
 */
export function boundMove(
  { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  from: number,
  to: number,
): [way: number, turn: number, speed: number, pull: number, spin: number, twist: number] {
  const size = (
    curve: IAutoMovieStagedCurve,
    at: number,
    low: number,
    high: number,
    order: 1 | 2,
  ): number => {
    let sum: number = 0;
    for (let k: number = 0; k < curve.width; ++k) {
      const { least, greatest } = Cubic.cubicRange(
        curve.coefficients,
        at + 4 * k,
        low,
        high,
        order,
      );
      sum += Math.max(least * least, greatest * greatest);
    }
    return Math.sqrt(sum);
  };
  const out: [number, number, number, number, number, number] = [
    0, 0, 0, 0, 0, 0,
  ];
  if (place.repeats || attitude.repeats)
    return [Infinity, Infinity, Infinity, Infinity, Infinity, Infinity];
  visit(place, from, to, (at, low, high) => {
    const speed: number = size(place, at, low, high, 1);
    out[0] += speed * (high - low);
    out[2] = Math.max(out[2], speed);
    out[3] = Math.max(out[3], size(place, at, low, high, 2));
  });
  visit(attitude, from, to, (at, low, high) => {
    let square: number[] = [0];
    for (let k: number = 0; k < 4; ++k) {
      const own: readonly number[] = [
        ...attitude.coefficients.subarray(at + 4 * k, at + 4 * k + 4),
      ];
      square = addPolynomials(square, multiplyPolynomials(own, own), 1);
    }
    const turns: readonly number[] = findRoots(
      square.slice(1).map((value, order) => (order + 1) * value),
      low,
      high,
    );
    const least: number = Math.sqrt(
      Math.min(
        ...[low, high, ...turns].map((second) => valuePolynomial(square, second)),
      ),
    );
    const rate: number = size(attitude, at, low, high, 1) / least;
    out[1] += 2 * rate * (high - low);
    out[4] = Math.max(out[4], 2 * rate);
    out[5] = Math.max(out[5], (2 * size(attitude, at, low, high, 2)) / least + 4 * rate * rate);
  });
  return out;
}

/** Visit the pieces of a curve that a range of seconds meets. */
function visit(
  { times, coefficients, width }: IAutoMovieStagedCurve,
  from: number,
  to: number,
  act: (at: number, low: number, high: number) => void,
): void {
  for (let piece: number = 0; piece + 1 < times.length; ++piece) {
    const [low, high]: [number, number] = [
      Math.max(from, times[piece]),
      Math.min(to, times[piece + 1]),
    ];
    if (
      low < high &&
      coefficients.subarray(4 * width * piece, 4 * width * (piece + 1)).some((
      value,
      at,
    ) => at % 4 !== 0 && value !== 0)
    )
      act(4 * width * piece, low - times[piece], high - times[piece]);
  }
}
