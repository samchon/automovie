import type { ILengthRates } from "./ILengthRates";
import type { IRates } from "./IRates";
import { rangeVectors } from "./rangeVectors";

/**
 * Bound the length of a vector over a time from the vector at both ends.
 *
 * @param from Three numbers at the begin.
 * @param to The same at the end.
 * @param rates How fast it changes.
 * @param seconds Length of the time.
 */
export function boundLength(
  from: ArrayLike<number>,
  to: ArrayLike<number>,
  rates: IRates,
  seconds: number,
): ILengthRates {
  return rangeVectors(from, to, [0], rates, seconds);
}
