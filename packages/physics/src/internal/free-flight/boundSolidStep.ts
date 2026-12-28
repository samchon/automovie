import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** Bound one solid's speed up to the next knot, never through a jump. */
export function boundSolidStep(
  { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  from: number,
  to: number,
  reach: number,
  local?: {
    readonly point: readonly [number, number, number];
    readonly diameter: number;
    readonly speed: number;
  },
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
  let lever = reach;
  if (local) {
    // In the solid's frame it suffices to bound the motion of the other
    // body. Every point starts within one diameter of its contact witness.
    const origin = new Float64Array(3);
    Cubic.readStagedCurve(place, from, "right", origin, undefined, 0);
    const dx = local.point[0] - origin[0]!;
    const dy = local.point[1] - origin[1]!;
    const dz = local.point[2] - origin[2]!;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    lever = Math.min(lever, distance + local.diameter + (local.speed + slide) * (end - from));
  }
  const speed = slide + 2 * lever * turn / (size - (end - from) * turn);
  return { end, speed, knot: end === limit };
}
