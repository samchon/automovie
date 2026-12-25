import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";

/**
 * Creates the radial and tangential polynomial with two or three radial terms.
 *
 * Coefficients follow OpenCV's order k1, k2, p1, p2, k3.
 * https://github.com/opencv/opencv/blob/0d7b24b1762e8aab85fc750e668dede0e7625003/modules/geometry/src/calibration_base.cpp
 *
 * @reference [OpenCV](https://github.com/opencv/opencv): the order of the coefficients
 */
export function createBrownPhotoLensModel(
  radialTerms: 2 | 3,
): IRecoveryPhotoLensModel {
  const third: boolean = radialTerms === 3;
  return {
    coefficients: third ? ["k1", "k2", "p1", "p2", "k3"] : ["k1", "k2", "p1", "p2"],
    straight: true,
    distort(
      x: number,
      y: number,
      c: readonly number[],
      out: AutoMovieVector2Tuple,
    ): void {
      const r2: number = x * x + y * y;
      const radial: number = 1 + r2 * (c[0]! + r2 * (c[1]! + (third ? r2 * c[4]! : 0)));
      const cross: number = 2 * x * y;
      out[0] = x * radial + c[2]! * cross + c[3]! * (r2 + 2 * x * x);
      out[1] = y * radial + c[2]! * (r2 + 2 * y * y) + c[3]! * cross;
    },
    differentiate(
      x: number,
      y: number,
      c: readonly number[],
    ): IRecoveryPhotoLensModel.IDerivative {
      const [k1, k2, p1, p2] = c as readonly [number, number, number, number];
      const k3: number = third ? c[4]! : 0;
      const r2: number = x * x + y * y;
      const r4: number = r2 * r2;
      const r6: number = r4 * r2;
      const radial: number = 1 + k1 * r2 + k2 * r4 + k3 * r6;
      const slope: number = 2 * (k1 + 2 * k2 * r2 + 3 * k3 * r4);
      const cross: number = 2 * x * y;
      const mixed: number = slope * x * y + 2 * p1 * x + 2 * p2 * y;
      const horizontal: number[] = [x * r2, x * r4, cross, r2 + 2 * x * x];
      const vertical: number[] = [y * r2, y * r4, r2 + 2 * y * y, cross];
      if (third) {
        horizontal.push(x * r6);
        vertical.push(y * r6);
      }
      return {
        ray: [
          radial + slope * x * x + 2 * p1 * y + 6 * p2 * x,
          mixed,
          mixed,
          radial + slope * y * y + 6 * p1 * y + 2 * p2 * x,
        ],
        coefficients: [horizontal, vertical],
      };
    },
    /**
     * The derivative is the identity plus a perturbation. The radial part of
     * the perturbation has the eigenvalues k1 r^2 + k2 r^4 + k3 r^6 and
     * 3 k1 r^2 + 5 k2 r^4 + 7 k3 r^6. The symmetric tangential part has row
     * sums of at most 8 r (|p1| + |p2|). One minus an outward sum bounds the
     * slope from below.
     */
    slope(radius: number, c: readonly number[]): number {
      if (radius < 0) return 0;
      const squared: number = up(radius * radius);
      let power: number = squared;
      let bound: number = 0;
      for (
        const [index, factor] of
        [[0, 3], [1, 5], ...(third ? [[4, 7]] : [])] as [number, number][]
      ) {
        bound = up(bound + up(up(factor * Math.abs(c[index]!)) * power));
        power = up(power * squared);
      }
      bound = up(bound + up(up(8 * radius) * up(Math.abs(c[2]!) + Math.abs(c[3]!))));
      return bound < 1 ? AutoMovieGeometryMath.adjacentFloat64(1 - bound, false) : 0;
    },
  };
}

function up(value: number): number {
  return value === 0
    ? 0
    : value < Number.MAX_VALUE
      ? AutoMovieGeometryMath.adjacentFloat64(value, true)
      : Infinity;
}
