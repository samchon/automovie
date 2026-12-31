import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";

/**
 * Bound the Taylor coefficients of a product by those of its factors, from the order 0 on.
 *
 * It has as many as the second factor has. One that the first factor leaves out counts as 0.
 */
export function joinTerms(first: readonly number[], second: readonly number[]): readonly number[] {
  return second.map((_, order) => {
    let sum: number = 0;
    for (let k: number = 0; k <= order; ++k) sum = upperSum(sum, upperProduct(first[k] ?? 0, second[order - k]!));
    return sum;
  });
}
