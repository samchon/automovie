import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";

/** Take a value for another one that is never farther from it than told. */
export function restRates({ terms, rest }: IRates, apart: number): IRates {
  return { terms, rest: (rest + Math.max(0, apart)) * (1 + SPARE) };
}
