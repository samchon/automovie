import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";

/** Bound the rate of a value. Its last order is not known, and a rest may change as fast as it likes. */
export function rateOfRates({ terms, rest }: IRates): IRates {
  return {
    terms: terms.slice(1).map((term, order) => (order + 1) * term * (1 + SPARE)),
    rest: rest === 0 ? 0 : Infinity,
  };
}
