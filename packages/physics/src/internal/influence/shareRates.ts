import type { INumberRates } from "./INumberRates";
import type { IRates } from "./IRates";
import { numberRates } from "./numberRates";

/**
 * Bound a number that is never below 0 or above 1.
 *
 * @param seconds Length of the time.
 */
export function shareRates(from: number, to: number, { terms: [size, ...others], rest }: IRates, seconds: number): INumberRates {
  const share: INumberRates = numberRates(from, to, { terms: [Math.min(size!, 1 + rest), ...others], rest }, seconds);
  return { ...share, least: Math.max(0, share.least), greatest: Math.min(1, share.greatest) };
}
