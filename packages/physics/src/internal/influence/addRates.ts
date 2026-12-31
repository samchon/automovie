import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";

/** Bound the sum or the difference of two values. */
export function addRates(a: IRates, b: IRates): IRates {
  const terms: number[] = [];
  for (let order: number = 0; order < Math.min(a.terms.length, b.terms.length); ++order)
    terms.push((a.terms[order]! + b.terms[order]!) * (1 + SPARE));
  return { terms, rest: (a.rest + b.rest) * (1 + SPARE) };
}
