import type { INumberRates } from "./INumberRates";
import { addRates } from "./addRates";
import { numberRates } from "./numberRates";

/**
 * Bound the sum of two numbers, or their difference.
 *
 * @param sign 1 for the sum, -1 for what the first one is above the second one.
 * @param seconds Length of the time.
 */
export function addNumberRates(a: INumberRates, b: INumberRates, sign: 1 | -1, seconds: number): INumberRates {
  return numberRates(a.from + sign * b.from, a.to + sign * b.to, addRates(a.rates, b.rates), seconds);
}
