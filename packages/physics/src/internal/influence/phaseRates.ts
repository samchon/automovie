import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound the sine or the cosine of a phase.
 *
 * Both are parts of `f = exp(i g)`, whose coefficients follow from `n fₙ = i Σ j gⱼ fₙ₋ⱼ` over `j` from 1 to `n`, with a size of 1.
 */
export function phaseRates({ terms, rest }: IRates): IRates {
  const out: number[] = [1];
  for (let order: number = 1; order < terms.length; ++order) {
    let sum: number = 0;
    for (let j: number = 1; j <= order; ++j) sum += sizeTimes(j * terms[j]!, out[order - j]!);
    out.push((sum / order) * (1 + SPARE));
  }
  return { terms: out, rest: Math.min(2, rest) };
}
