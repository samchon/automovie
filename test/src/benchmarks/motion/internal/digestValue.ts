import { digest } from "./digest.ts";
import { stringifyObservation } from "./stringifyObservation.ts";

/** Compare independent compilations even when only one shares equal subtrees. */
export function digestValue(value: unknown): string {
  return digest(stringifyObservation(value, false, "value"));
}
