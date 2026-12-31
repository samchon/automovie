import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";
import { sizeTimes } from "./sizeTimes";

/** Bound a value times a constant of a given size. */
export function scaleRates({ terms, rest }: IRates, size: number): IRates {
  return {
    terms: terms.map((term) => sizeTimes(term, size) * (1 + SPARE)),
    rest: sizeTimes(rest, size) * (1 + SPARE),
  };
}
