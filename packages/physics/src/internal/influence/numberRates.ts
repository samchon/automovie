import { SPARE } from "../free-flight/SPARE";
import type { INumberRates } from "./INumberRates";
import type { IRange } from "./IRange";
import type { IRates } from "./IRates";
import { rangeBetween } from "./rangeBetween";

/**
 * Bound a number over a time from its values at both ends and its rates.
 *
 * @param seconds Length of the time.
 */
export function numberRates(from: number, to: number, rates: IRates, seconds: number): INumberRates {
  const { least, greatest }: IRange = rangeBetween(from, to, rates, seconds);
  const { terms: [size, ...others], rest }: IRates = rates;
  // The smooth part alone is no greater than the number and the rest.
  const most: number = (Math.max(-least, greatest) + rest) * (1 + SPARE);
  // At either endpoint and everywhere between, the derivative differs from
  // its mean by at most half the interval times the greatest second derivative.
  if (others.length >= 2 && seconds > 0 && rest < Infinity) {
    const secant: number = (Math.abs(to - from) + 2 * rest) / seconds;
    others[0] = Math.min(others[0]!, (secant + seconds * others[1]!) * (1 + SPARE));
  }
  return { from, to, least, greatest, rates: { terms: [Math.min(size!, most), ...others], rest } };
}
