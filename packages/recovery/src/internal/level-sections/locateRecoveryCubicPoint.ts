import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { prepareRecoveryCubicJet } from "./prepareRecoveryCubicJet";

/**
 * Find where along a cubic a point lies, at or after a given parameter.
 *
 * The nearest of evenly spaced samples brackets the place, and the bracket is
 * halved until the parameter has no finer value. A cubic that comes back to
 * itself between two neighbouring samples can give the other pass.
 *
 * @param controls The cubic.
 * @param point A point on it, up to rounding.
 * @param from The least parameter to consider.
 * @param jet The derivatives of these controls. Prepare them once to locate several
 *   points.
 */
export function locateRecoveryCubicPoint(
  controls: AutoMovieCubicBezierControls3,
  point: Readonly<AutoMovieVector3Tuple>,
  from: number,
  jet: ReturnType<typeof prepareRecoveryCubicJet> = prepareRecoveryCubicJet(controls),
): number {
  const [polynomial, tangentPoly, accelPoly]: ReturnType<typeof prepareRecoveryCubicJet> = jet;
  const px: number = point[0];
  const py: number = point[1];
  const pz: number = point[2];

  function alongAndSlope(
    t: number,
    at: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      polynomial,
      t,
    ),
  ): readonly [number, number] {
    const vel: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      tangentPoly,
      t,
    );
    const acc: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      accelPoly,
      t,
    );
    const dx: number = at[0] - px;
    const dy: number = at[1] - py;
    const dz: number = at[2] - pz;
    const f: number = dx * vel[0] + dy * vel[1] + dz * vel[2];
    const df: number =
      vel[0] * vel[0] +
      vel[1] * vel[1] +
      vel[2] * vel[2] +
      dx * acc[0] +
      dy * acc[1] +
      dz * acc[2];
    return [f, df];
  }

  const step: number = (1 - from) / SAMPLES;
  let nearest: number = 0;
  let least: number = Infinity;
  // The curve at the nearest sample, where the search starts.
  let place: AutoMovieVector3Tuple | undefined;
  for (let i: number = 0; i <= SAMPLES; i++) {
    const at: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      polynomial,
      from + i * step,
    );
    const distance: number = AutoMovieGeometryMath.hypot(at[0] - px, at[1] - py, at[2] - pz);
    if (distance < least) {
      least = distance;
      nearest = i;
      place = at;
    }
  }
  let low: number = from + Math.max(0, nearest - 1) * step;
  let high: number =
    nearest === SAMPLES ? 1 : Math.min(1, from + (nearest + 1) * step);
  if (low >= high) return low;
  if (nearest === 0 && alongAndSlope(from, place)[0] >= 0) return from;
  if (nearest === SAMPLES && alongAndSlope(1)[0] <= 0) return 1;

  // Safeguarded Newton-bisection on f(t) = (B(t) - P) · B'(t) = 0 to binary64
  // precision so nearby vertices on shared level seams preserve exact ordering.
  let cur: number = from + nearest * step;
  if (cur <= low || cur >= high) {
    cur = low + (high - low) / 2;
    place = undefined;
  }
  for (let iter: number = 0; iter < 60; ++iter) {
    const [f, df]: readonly [number, number] = alongAndSlope(cur, place);
    place = undefined;
    if (f === 0) return cur;
    if (f < 0) low = cur;
    else high = cur;
    const mid: number = low + (high - low) / 2;
    if (mid <= low || mid >= high) return low;
    let next: number = mid;
    if (df > 0) {
      const delta: number = f / df;
      if (Math.abs(delta) <= 2 * Number.EPSILON * Math.max(1, cur)) {
        const neighbor: number = AutoMovieGeometryMath.adjacentFloat64(
          cur,
          f < 0,
        );
        if (neighbor >= low && neighbor <= high) {
          const [fn]: readonly [number, number] = alongAndSlope(neighbor);
          if (fn === 0) return neighbor;
          if ((f < 0) !== (fn < 0))
            return Math.abs(fn) < Math.abs(f) ? neighbor : cur;
        }
      }
      const newton: number = cur - delta;
      if (newton > low && newton < high) next = newton;
    }
    if (next <= low || next >= high) return cur;
    cur = next;
  }
  return low + (high - low) / 2;
}

/** Sixteen probes over [from, 1] comfortably bracket the up to five distance extrema of a cubic. */
const SAMPLES: number = 16;
