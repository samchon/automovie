import type { INumberRates } from "./INumberRates";
import { numberRates } from "./numberRates";
import { pickRates } from "./pickRates";
import { restRates } from "./restRates";
import { stillRates } from "./stillRates";

/**
 * Bound the size of a number, which bends where it passes 0.
 *
 * @param seconds Length of the time.
 */
export function sizeRates({ from, to, least, greatest, rates }: INumberRates, seconds: number): INumberRates {
  const beyond: number = Math.min(-least, greatest);
  const size: INumberRates = numberRates(
    Math.abs(from),
    Math.abs(to),
    pickRates(seconds, restRates(rates, 2 * beyond), restRates(stillRates(0), Math.max(-least, greatest))),
    seconds,
  );
  return {
    ...size,
    least: Math.max(size.least, least, -greatest, 0),
    greatest: Math.min(size.greatest, Math.max(-least, greatest)),
  };
}
