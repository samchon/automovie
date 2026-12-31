import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import type { ILengthRates } from "./ILengthRates";
import type { IRates } from "./IRates";
import { multiplyRates } from "./multiplyRates";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound the lengths of several vectors together over a time from all of them at both ends.
 *
 * Each leaves the line between both ends by at most a quarter of `b`, its greatest half second rate times the square of the time.
 *
 * @param from Three numbers for each vector at the begin.
 * @param to The same at the end.
 * @param offsets Where the numbers of each vector begin in both lists. At least one.
 * @param rates How fast each of them changes.
 * @param seconds Length of the time.
 */
export function rangeVectors(
  from: ArrayLike<number>,
  to: ArrayLike<number>,
  offsets: readonly number[],
  { terms, rest }: IRates,
  seconds: number,
): ILengthRates {
  const bend: number = sizeTimes(terms[2]!, seconds * seconds) / 4 + 2 * rest;
  const travel: number = sizeTimes(terms[1]!, seconds / 2) + 2 * rest;
  let longest: number = 0;
  let [least, greatest]: [number, number] = [Infinity, 0];
  for (const at of offsets) {
    const [x, y, z]: readonly number[] = [from[at]!, from[at + 1]!, from[at + 2]!];
    const [u, v, w]: readonly number[] = [to[at]! - x!, to[at + 1]! - y!, to[at + 2]! - z!];
    const begun: number = upperHypot3(x!, y!, z!);
    const ended: number = upperHypot3(to[at]!, to[at + 1]!, to[at + 2]!);
    longest = Math.max(longest, upperHypot3(u!, v!, w!));
    const beside: number = (bend + SPARE * (begun + ended)) * (1 + SPARE);
    const whole: number = u! * u! + v! * v! + w! * w!;
    /** Share of the line at which it comes next to 0. */
    const share: number = whole > 0
      ? Math.min(1, Math.max(0, -(x! * u! + y! * v! + z! * w!) / whole))
      : 0;
    const [a, b, c]: readonly number[] = [x! + share * u!, y! + share * v!, z! + share * w!];
    // The distances travelled from the two ends sum to at most the
    // speed bound times the duration. This is sharper for fast gusts
    // whose second derivative would allow the vector to vanish.
    const mean: number = begun / 2 + ended / 2;
    const way: number = (travel + SPARE * mean) * (1 + SPARE);
    least = Math.min(least, Math.max(0, mean - way, Math.sqrt(a! * a! + b! * b! + c! * c!) - beside));
    greatest = Math.max(greatest, Math.min(mean + way, Math.max(begun, ended) + beside) * (1 + SPARE));
  }
  // The smooth part alone is no longer than that and the rest.
  // The mean derivative of each smooth vector is its chord divided by
  // time, up to the two endpoint remainders. Its departure from that mean
  // is at most half the time times the bound of the second derivative.
  const rates: number[] = [greatest + rest, ...terms.slice(1)];
  if (seconds > 0 && terms.length > 2)
    rates[1] = Math.min(rates[1]!, ((longest + 2 * rest) / seconds + seconds * terms[2]!) * (1 + SPARE));
  const vector: IRates = { terms: rates, rest };
  return { vector, square: multiplyRates(vector, vector), least, greatest };
}
