import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";

/**
 * Bound the numbers of a curve together over `[from, to)`, in which it has no knot.
 *
 * Each is a Euclidean length, rounded up. The error of evaluating a cubic is a share of the sum of the sizes
 * of its terms, which is added.
 */
export function boundCurveMotion(
  curve: IAutoMovieStagedCurve,
  from: number,
  to: number,
): {
  /** Of the sums of the sizes of all terms. */
  readonly reach: number;
  /** Of the rates. */
  readonly speed: number;
  /** Of the rates of the rates. */
  readonly acceleration: number;
  /** Of the cubic coefficients, a sixth of the third rates. No rate of a higher order is left. */
  readonly cubic: number;
} {
  const { times, repeats, width, coefficients } = curve;
  const { piece, pass, seconds, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, from, "right", repeats?.count);
  let reach: number = 0;
  let speed: number = 0;
  let acceleration: number = 0;
  let cubic: number = 0;
  if (outside) {
    const held: Float64Array = new Float64Array(width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, from, "right", held);
    for (const value of held) reach = upperHypot3(reach, value, 0);
    // The held value is the sum of a piece, whose terms may be greater than it.
    if (seconds === 0) return { reach, speed, acceleration, cubic };
  }
  const last: number = outside
    ? seconds
    : Math.max(seconds, to - AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece, pass));
  for (let axis: number = 0; axis < width; ++axis) {
    const base: number = 4 * (width * piece + axis);
    const b: number = Math.abs(coefficients[base + 1]!);
    const c: number = Math.abs(coefficients[base + 2]!);
    const d: number = Math.abs(coefficients[base + 3]!);
    const terms: number = Math.abs(coefficients[base]!) +
      last * (b + last * (c + last * d)) +
      Math.abs(pass * (repeats?.rise[axis] ?? 0));
    reach = upperHypot3(reach, terms * (1 + SPARE), 0);
    if (outside) continue;
    speed = upperHypot3(
      speed,
      greatest(coefficients, base, seconds, last, 1) + SPARE * (b + last * (2 * c + 3 * last * d)),
      0,
    );
    acceleration = upperHypot3(
      acceleration,
      greatest(coefficients, base, seconds, last, 2) + SPARE * (2 * c + 6 * last * d),
      0,
    );
    cubic = upperHypot3(cubic, d, 0);
  }
  return { reach, speed, acceleration, cubic };
}

/** Greatest size of the rate of a cubic, or of the rate of that. */
function greatest(
  coefficients: Float64Array,
  base: number,
  from: number,
  to: number,
  order: 1 | 2,
): number {
  const { least, greatest: most } = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, base, from, to, order);
  return Math.max(-least, most);
}
