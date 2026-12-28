import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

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
 */
export function locateRecoveryCubicPoint(
  controls: AutoMovieCubicBezierControls3,
  point: Readonly<AutoMovieVector3Tuple>,
  from: number,
): number {
  const polynomial: AutoMovieVector3Tuple[] = controls.map(
    (p): AutoMovieVector3Tuple => [...p],
  );
  const tangentPoly: AutoMovieVector3Tuple[] =
    AutoMovieGeometryBernsteinAlgebra64.tangent(polynomial);
  const accelPoly: AutoMovieVector3Tuple[] =
    AutoMovieGeometryBernsteinAlgebra64.tangent(tangentPoly);
  const px: number = point[0];
  const py: number = point[1];
  const pz: number = point[2];

  function alongAndSlope(t: number): readonly [number, number] {
    const at: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      polynomial,
      t,
    );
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

  function away(t: number): number {
    const at: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      polynomial,
      t,
    );
    return AutoMovieGeometryMath.hypot(at[0] - px, at[1] - py, at[2] - pz);
  }

  const step: number = (1 - from) / SAMPLES;
  let nearest: number = 0;
  let least: number = Infinity;
  for (let i: number = 0; i <= SAMPLES; i++) {
    const distance: number = away(from + i * step);
    if (distance < least) {
      least = distance;
      nearest = i;
    }
  }
  let low: number = from + Math.max(0, nearest - 1) * step;
  let high: number =
    nearest === SAMPLES ? 1 : Math.min(1, from + (nearest + 1) * step);
  if (low >= high) return low;

  // Safeguarded Newton-bisection on f(t) = (B(t) - P) · B'(t) = 0 using hoisted derivatives.
  let cur: number = from + nearest * step;
  if (cur <= low || cur >= high) cur = low + (high - low) / 2;
  for (let iter: number = 0; iter < 54; ++iter) {
    if (high - low <= PARAMETER_TOLERANCE) return low + (high - low) / 2;
    const [f, df]: readonly [number, number] = alongAndSlope(cur);
    if (f === 0) return cur;
    if (f < 0) low = cur;
    else high = cur;
    if (high - low <= PARAMETER_TOLERANCE) return cur;
    let next: number = low + (high - low) / 2;
    if (df > 0) {
      const newton: number = cur - f / df;
      if (newton > low && newton < high) next = newton;
    }
    if (next <= low || next >= high) return cur;
    cur = next;
  }
  return low + (high - low) / 2;
}

/** Sixteen probes over [from, 1] comfortably bracket the up to five distance extrema of a cubic. */
const SAMPLES: number = 16;

/** Parameter tolerance well below the sqrt(EPS) nearest-point precision (~1e-8). */
const PARAMETER_TOLERANCE: number = 1e-12;
