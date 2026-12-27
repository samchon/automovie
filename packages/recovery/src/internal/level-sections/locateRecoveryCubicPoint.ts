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
  function along(t: number): number {
    const at: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      polynomial,
      t,
    ),
      tangent: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
        AutoMovieGeometryBernsteinAlgebra64.tangent(polynomial),
        t,
      );
    return at.reduce(
      (sum: number, x: number, axis: number): number => sum + (x - point[axis]!) * tangent[axis]!,
      0,
    );
  }
  function away(t: number): number {
    const at: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      polynomial,
      t,
    );
    return AutoMovieGeometryMath.hypot(
      at[0] - point[0],
      at[1] - point[1],
      at[2] - point[2],
    );
  }
  const step: number = (1 - from) / SAMPLES;
  let nearest: number = 0,
    least: number = Infinity;
  for (let i: number = 0; i <= SAMPLES; i++) {
    const distance: number = away(from + i * step);
    if (distance < least) {
      least = distance;
      nearest = i;
    }
  }
  let low: number = from + Math.max(0, nearest - 1) * step,
    high: number = nearest === SAMPLES
      ? 1
      : Math.min(1, from + (nearest + 1) * step);
  // Before the nearest place the tangent leads to the point, after it away from it.
  for (;;) {
    const middle: number = low + (high - low) / 2;
    if (middle <= low || middle >= high) return low;
    if (along(middle) < 0) low = middle;
    else high = middle;
  }
}

/** Samples of one cubic, many times the five places where its distance to a point can turn. */
const SAMPLES: number = 64;
