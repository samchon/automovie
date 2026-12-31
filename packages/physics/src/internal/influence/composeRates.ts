import type { IRates } from "./IRates";
import { addRates } from "./addRates";
import { multiplyRates } from "./multiplyRates";
import { stillRates } from "./stillRates";

/**
 * Bound a smooth function of a number.
 *
 * With `x = x₀ + d` it is `Σ fₙ dⁿ`, and `d` has no order 0. So the orders that are left out add nothing to those that are kept.
 *
 * @param value The number. Nothing is bounded where it is not smooth.
 * @param coefficients Greatest size of each Taylor coefficient `fₙ` of the function at every value of the number, from order 0 to
 *   order 5.
 */
export function composeRates({ terms, rest }: IRates, coefficients: readonly number[]): IRates {
  if (rest > 0) return { terms: terms.map(() => Infinity), rest: Infinity };
  const apart: IRates = { terms: [0, ...terms.slice(1)], rest: 0 };
  let sum: IRates = stillRates(coefficients[coefficients.length - 1]!);
  for (let order: number = coefficients.length - 2; order >= 0; --order)
    sum = addRates(multiplyRates(sum, apart), stillRates(coefficients[order]!));
  return sum;
}
