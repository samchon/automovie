import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound a product whose size is at most the product of both sizes: of numbers, of a number and a vector, a dot or cross
 * product, or a vector that is turned.
 */
export function multiplyRates(a: IRates, b: IRates): IRates {
  const terms: number[] = [];
  for (let order: number = 0; order < Math.min(a.terms.length, b.terms.length); ++order) {
    let sum: number = 0;
    for (let k: number = 0; k <= order; ++k) sum += sizeTimes(a.terms[k]!, b.terms[order - k]!);
    terms.push(sum * (1 + SPARE));
  }
  return {
    terms,
    rest: (sizeTimes(a.rest, b.terms[0]! + b.rest) + sizeTimes(a.terms[0]!, b.rest)) * (1 + SPARE),
  };
}
