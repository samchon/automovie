import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { prepareHumanVariationDrawUniforms } from "./prepareHumanVariationDrawUniforms";

/**
 * The truncated standard normal values of one repeat of a slot.
 * Parameter count: The slot's number of components, 1 to 3.
 * Returns: The reader, from the slot's stream and the repeat's index, of one
 * value in [-`TRUNCATE`, `TRUNCATE`] per component.
 */
export function prepareHumanVariationDrawNormals(
  count: 1 | 2 | 3,
): (draws: IAutoMovieMotionHumanActionContext.ISeries) => number[] {
  const uniforms: ReturnType<typeof prepareHumanVariationDrawUniforms> =
    prepareHumanVariationDrawUniforms(count);
  return (draws: IAutoMovieMotionHumanActionContext.ISeries): number[] =>
    uniforms(draws).map((u: number): number =>
      quantile(TAIL + u * (1 - 2 * TAIL)),
    );
}

/**
 * The mass of the standard normal below `-TRUNCATE`: `Phi(-2)`.
 */
const TAIL: number = 0.022750131948179195;

/**
 * The standard normal's quantile function, by Acklam's rational approximation
 * (relative error below 1.15e-9).
 * Parameter p: A probability in (0, 1).
 * Returns: The value the standard normal lies below with probability `p`.
 */
function quantile(p: number): number {
  if (p < LOW) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - LOW) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q: number = p - 0.5;
  const r: number = q * q;
  return (
    ((((((A[0] * r + A[1]) * r + A[2]) * r + A[3]) * r + A[4]) * r + A[5]) *
      q) /
    (((((B[0] * r + B[1]) * r + B[2]) * r + B[3]) * r + B[4]) * r + 1)
  );
}

/**
 * The quantile's tail form.
 */
function tail(q: number): number {
  return (
    (((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) /
    ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1)
  );
}

/**
 * Below this probability, and above its complement, the quantile uses its tail
 * form.
 */
const LOW: number = 0.02425;

/**
 * The numerator of the quantile's central form.
 */
const A: readonly [number, number, number, number, number, number] = [
  -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
  1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
];

/**
 * The denominator of the quantile's central form.
 */
const B: readonly [number, number, number, number, number] = [
  -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
  6.680131188771972e1, -1.328068155288572e1,
];

/**
 * The numerator of the quantile's tail form.
 */
const C: readonly [number, number, number, number, number, number] = [
  -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
  -2.549732539343734, 4.374664141464968, 2.938163982698783,
];

/**
 * The denominator of the quantile's tail form.
 */
const D: readonly [number, number, number, number] = [
  7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
  3.754408661907416,
];
