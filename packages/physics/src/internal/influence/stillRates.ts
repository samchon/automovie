import type { IRates } from "./IRates";

/** Bound a value that stays as it is by its size. */
export function stillRates(size: number): IRates {
  return { terms: [size, 0, 0, 0, 0, 0], rest: 0 };
}
