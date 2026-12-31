import type { INumberRates } from "./INumberRates";
import type { IRates } from "./IRates";
import { pickRates } from "./pickRates";
import { restRates } from "./restRates";
import { stillRates } from "./stillRates";

/**
 * Bound what a number is above 0, and 0 where it is below.
 *
 * It bends at 0. So it is taken for the number or for 0, with the greatest difference from the other one.
 *
 * @param seconds Length of the time.
 */
export function aboveRates({ least, greatest, rates }: INumberRates, seconds: number): IRates {
  return pickRates(seconds, restRates(rates, -least), restRates(stillRates(0), greatest));
}
