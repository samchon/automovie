import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";

/** Bound one solid's speed up to the next knot, never through a jump. */
export function boundSolidStep(
  { place, attitude }: AutoMoviePhysicsFlight.ISolid,
  balls: Float64Array,
  at: number,
  from: number,
  to: number,
): { readonly end: number; readonly speed: number; readonly knot: boolean } {
  let limit = Infinity;
  let square = 0;
  const rate = ({ times, repeats, width, coefficients }: IAutoMovieStagedCurve): number => {
    const { piece, pass, seconds, outside } = Cubic.locateCurvePiece(times, from, "right", repeats?.count);
    if (outside) {
      if (from < times[0]) limit = Math.min(limit, times[0]);
      return 0;
    }
    limit = Math.min(limit, Cubic.curveKnotSecond(times, piece + 1, pass));
    const last = seconds + (Math.min(to, limit) - from);
    let sum = 0;
    for (let axis = 0; axis < width; ++axis) {
      const base = 4 * (width * piece + axis);
      // Each velocity is quadratic. Its absolute maximum is at an end or the vertex.
      let largest = Math.max(
        Math.abs(Cubic.cubicRate(coefficients, base, seconds)),
        Math.abs(Cubic.cubicRate(coefficients, base, last)),
      );
      if (coefficients[base + 3] !== 0) {
        const turn = -coefficients[base + 2] / (3 * coefficients[base + 3]);
        if (turn > seconds && turn < last)
          largest = Math.max(largest, Math.abs(Cubic.cubicRate(coefficients, base, turn)));
      }
      sum += largest * largest;
      if (width === 4) {
        const value = Cubic.cubicValue(coefficients, base, seconds) + pass * (repeats?.rise[axis] ?? 0);
        square += value * value;
      }
    }
    return Math.sqrt(sum);
  };
  const slide = rate(place);
  const turn = rate(attitude);
  let end = Math.min(to, limit);
  if (turn === 0) return { end, speed: slide, knot: end === limit };
  // |q(t)| >= |q(0)| - t max|q'|. Retain at least half the starting
  // length so that the angular rate 2 |q'| / |q| stays bounded.
  const size = Math.sqrt(square);
  end = Math.min(end, from + size / (2 * turn));
  const x = balls[at];
  const y = balls[at + 1];
  const z = balls[at + 2];
  const lever = balls[at + 3] + Math.sqrt(x * x + y * y + z * z);
  const speed = slide + 2 * lever * turn / (size - (end - from) * turn);
  return { end, speed, knot: end === limit };
}
