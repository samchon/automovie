import { upperHalf } from "../clearance/upperHalf";
import { upperSum } from "../clearance/upperSum";

/**
 * Outward-rounded midpoint of two nonnegative binary64 numbers.
 *
 * Halves each operand separately only when their upper sum overflows, so the
 * returned bound is never below `(left + right) / 2`.
 */
export function upperMidpoint(left: number, right: number): number {
  const sum: number = upperSum(left, right);
  return sum === Infinity
    ? upperSum(upperHalf(left), upperHalf(right))
    : upperHalf(sum);
}
