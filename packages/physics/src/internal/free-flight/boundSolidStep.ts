import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "./SPARE";

/**
 * Bound one solid's speed up to the next knot, never through a jump.
 *
 * @returns A speed rounded up. It is infinite, and the end lies at the begin, where the attitude may lose its length.
 */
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
  /** Rounding in the four numbers of the attitude at the begin. */
  let blur = 0;
  const rate = ({ times, repeats, width, coefficients }: IAutoMovieStagedCurve): number => {
    const { piece, pass, seconds, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, from, "right", repeats?.count);
    if (outside) {
      if (from < times[0]) limit = Math.min(limit, times[0]);
      return 0;
    }
    limit = Math.min(limit, AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece + 1, pass));
    const last = seconds + (Math.min(to, limit) - from);
    let sum = 0;
    for (let axis = 0; axis < width; ++axis) {
      const base = 4 * (width * piece + axis);
      const b = Math.abs(coefficients[base + 1]);
      const c = Math.abs(coefficients[base + 2]);
      const d = Math.abs(coefficients[base + 3]);
      // Each velocity is quadratic. Its absolute maximum is at an end or the vertex.
      let largest = Math.max(
        Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, base, seconds)),
        Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, base, last)),
      );
      if (d > 0) {
        const turn = -coefficients[base + 2] / (3 * coefficients[base + 3]);
        if (turn > seconds && turn < last)
          largest = Math.max(largest, Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, base, turn)));
      }
      // The terms may cancel, so the margin follows their magnitudes.
      largest += SPARE * (b + last * (2 * c + 3 * last * d));
      sum += largest * largest;
      if (width === 4) {
        const rise = pass * (repeats?.rise[axis] ?? 0);
        const value = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, base, seconds) + rise;
        square += value * value;
        blur += SPARE * (Math.abs(coefficients[base]) + seconds * (b + seconds * (c + seconds * d)) + Math.abs(rise));
      }
    }
    return upperProduct(Math.sqrt(sum), 1 + SPARE);
  };
  const slide = rate(place);
  const turn = rate(attitude);
  let end = Math.min(to, limit);
  if (turn === 0) return { end, speed: slide, knot: end === limit };
  // |q(t)| >= |q(0)| - t max|q'|. Retain at least half the starting
  // length so that the angular rate 2 |q'| / |q| stays bounded.
  const size = lowerSum(Math.sqrt(square) * (1 - SPARE), -blur);
  if (size <= 0) return { end: from, speed: Infinity, knot: false };
  end = Math.min(end, from + size / (2 * turn));
  const seconds = upperSum(end, -from);
  let lever = reach;
  if (local) {
    // In the solid's frame it suffices to bound the motion of the other
    // body. Every point starts within one diameter of its contact witness.
    const origin = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, from, "right", origin, undefined, 0);
    const [x, y, z] = local.point;
    const distance = upperSum(
      upperHypot3(x - origin[0]!, y - origin[1]!, z - origin[2]!),
      SPARE * (Math.abs(x) + Math.abs(y) + Math.abs(z) +
        Math.abs(origin[0]!) + Math.abs(origin[1]!) + Math.abs(origin[2]!)),
    );
    lever = Math.min(
      lever,
      upperSum(
        upperSum(distance, local.diameter),
        upperProduct(upperSum(local.speed, slide), seconds),
      ),
    );
  }
  const left = lowerSum(size, -upperProduct(seconds, turn));
  if (left <= 0) return { end: from, speed: Infinity, knot: false };
  const swing = upperProduct(2, upperProduct(lever, turn)) / left;
  return { end, speed: upperSum(slide, upperProduct(swing, 1 + SPARE)), knot: end === limit };
}
