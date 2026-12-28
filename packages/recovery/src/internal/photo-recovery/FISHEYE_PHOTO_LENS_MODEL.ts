import {
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";

/**
 * Projection by the angle t from the lens axis: the distance from the centre is
 * t (1 + k1 t^2 + k2 t^4 + k3 t^6 + k4 t^8), where a pinhole has tan t.
 *
 * @reference [COLMAP](https://github.com/colmap/colmap): the fisheye lens
 */
export const FISHEYE_PHOTO_LENS_MODEL: IRecoveryPhotoLensModel = {
  coefficients: ["k1", "k2", "k3", "k4"],
  straight: false,
  distort(
    x: number,
    y: number,
    c: readonly number[],
    out: AutoMovieVector2Tuple,
  ): void {
    const radius: number = AutoMovieGeometryMath.hypot(x, y);
    const angle: number = AutoMovieGeometryMath.atan2(radius, 1);
    const factor: number = radius === 0 ? 1 : (angle * polynomial(angle * angle, [1, ...c])) / radius;
    out[0] = x * factor;
    out[1] = y * factor;
  },
  differentiate(
    x: number,
    y: number,
    c: readonly number[],
  ): IRecoveryPhotoLensModel.IDerivative {
    const radius: number = AutoMovieGeometryMath.hypot(x, y);
    if (radius === 0)
      return { ray: [1, 0, 0, 1], coefficients: [[0, 0, 0, 0], [0, 0, 0, 0]] };
    const nx: number = x / radius;
    const ny: number = y / radius;
    const angle: number = AutoMovieGeometryMath.atan2(radius, 1);
    const squared: number = angle * angle;
    // Across the radius the ray scales by the factor, along it by the derivative.
    const across: number = (angle * polynomial(squared, [1, ...c])) / radius;
    const along: number = polynomial(squared, slopes(c)) / (1 + radius * radius);
    const powers: number[] = c.map((_: number, k: number): number => AutoMovieGeometryMath.pow(angle, 2 * k + 3));
    return {
      ray: [
        across + (along - across) * nx * nx,
        (along - across) * nx * ny,
        (along - across) * nx * ny,
        across + (along - across) * ny * ny,
      ],
      coefficients: [powers.map((p: number): number => nx * p), powers.map((
        p: number,
      ): number => ny * p)],
    };
  },
  /**
   * The derivative is symmetric with the slopes along and across the radius.
   * The slope across is the mean of the slopes along on the way from the axis,
   * so the smallest slope along bounds both. It is cos^2 t times a polynomial
   * in t^2. On an interval the polynomial is at least its smallest Bernstein
   * coefficient. Halve every interval whose bound is less than half of a value
   * that is attained.
   */
  slope(radius: number, c: readonly number[]): number {
    if (radius < 0 || radius === Infinity) return 0;
    const edgeAngle = AutoMovieGeometryMath.atan2(radius, 1);
    const end = edgeAngle * edgeAngle;
    const terms: number[] = slopes(c).map((value: number, k: number): number => value * AutoMovieGeometryMath.pow(end, k));
    // Power to Bernstein coefficients on [0, 1].
    const start: number[] = terms.map((_: number, j: number): number =>
      terms.slice(0, j + 1).reduce((
        sum: number,
        value: number,
        i: number,
      ): number => sum + (value * choose(j, i)) / choose(4, i), 0),
    );
    const rounding: number = 64 * Number.EPSILON * terms.reduce((
      sum: number,
      value: number,
    ): number => sum + Math.abs(value), 0);
    const pending: { from: number; to: number; depth: number; controls: number[] }[] = [
      { from: 0, to: 1, depth: 0, controls: start },
    ];
    let bound: number = Infinity;
    while (pending.length !== 0) {
      const { from, to, depth, controls } = pending.pop()!;
      const attained: number = Math.min(shrink(from * end) * controls[0]!, shrink(to * end) * controls[4]!);
      const lower: number = shrink(to * end) * (Math.min(...controls) - rounding);
      // A slope whose terms overflowed fails the acceptance.
      const rising: boolean = attained > 0;
      if (!rising) return 0;
      if (lower >= attained / 2) {
        bound = Math.min(bound, lower);
        continue;
      }
      if (depth >= MAX_FISHEYE_SLOPE_SPLITS || to - from <= MIN_FISHEYE_SLOPE_SPAN)
        return 0;
      const middle: number = (from + to) / 2;
      const [left, right] = AutoMovieGeometryBernsteinSubdivision64.splitS(controls, 0.5);
      pending.push(
        { from, to: middle, depth: depth + 1, controls: left! },
        { from: middle, to, depth: depth + 1, controls: right! },
      );
    }
    return bound * (1 - 8 * Number.EPSILON);
  },
};

/** Cap Bernstein slope subdivision depth (2^-20 ≈ 9.5e-7) so tangential zeros cannot explode the stack. */
const MAX_FISHEYE_SLOPE_SPLITS: number = 20;
const MIN_FISHEYE_SLOPE_SPAN: number = 1e-6;

/** Coefficients of the derivative of t (1 + k1 t^2 + ...) as a polynomial in t^2. */
function slopes(c: readonly number[]): number[] {
  return [
    1,
    ...c.map((value: number, k: number): number => (2 * k + 3) * value),
  ];
}

function polynomial(at: number, c: readonly number[]): number {
  return c.reduceRight(
    (sum: number, value: number): number => sum * at + value,
    0,
  );
}

function shrink(squaredAngle: number): number {
  const cosine = AutoMovieGeometryMath.cos(Math.sqrt(squaredAngle));
  return cosine * cosine;
}

function choose(n: number, k: number): number {
  let value: number = 1;
  for (let i: number = 1; i <= k; ++i) value = (value * (n - k + i)) / i;
  return value;
}
