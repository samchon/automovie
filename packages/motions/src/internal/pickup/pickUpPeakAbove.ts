import { peak } from "../trace-timing/human-trace-keyed/peak";

/**
 * Return the exact peak if it can exceed the limit. For every u in [0, 1],
 * Horner's absolute intermediate values are bounded by adding the absolute
 * coefficients in the same descending order. This holds after rounding too,
 * by monotonicity of multiplication by u and addition of nonnegative terms.
 * A loose bound still requires the usual stationary-point search.
 */
export function pickUpPeakAbove(
  coefficients: readonly number[],
  limit: number,
): number | undefined {
  let upper: number = 0;
  for (let i: number = coefficients.length - 1; i >= 0; --i)
    upper += Math.abs(coefficients[i]!);
  return upper <= limit ? undefined : peak(coefficients);
}
