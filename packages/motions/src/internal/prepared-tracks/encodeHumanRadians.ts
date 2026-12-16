import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { retainsHumanPolynomial } from "./retainsHumanPolynomial";

/** Convert degree coefficients once, rejecting any loss of a significant term. */
export function encodeHumanRadians(
  curve: IAutoMovieMotionHumanPreparedCurve,
): IAutoMovieMotionHumanPreparedCurve | null {
  const coefficients: number[] = new Array<number>(curve.coefficients.length);
  for (let i: number = 0; i < coefficients.length; ++i) {
    const value: number = curve.coefficients[i]!;
    // Preserve ordinary rounding. Move the division first only where
    // multiplication by pi would overflow a finite degree coefficient.
    const product: number = value * Math.PI;
    const radians: number = Number.isFinite(product)
      ? product / 180
      : (value / 180) * Math.PI;
    if (!Number.isFinite(radians)) return null;
    // Only binary64 subnormals can lose relative precision on this scale.
    if (value !== 0 && Math.abs(radians) < 2 ** -1022 &&
        !retainsHumanPolynomial(0, value, (radians * 180) / Math.PI))
      return null;
    coefficients[i] = radians;
  }
  return { ...curve, coefficients };
}
