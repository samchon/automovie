import { SPARE } from "../free-flight/SPARE";
import type { IRange } from "./IRange";
import type { IRates } from "./IRates";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound a number over a time from its values at both ends.
 *
 * With `b` as the greatest size of half of its second rate times the square of the time, it leaves the line between both
 * values by at most `b u (1 - u)` at the share `u`. So it stays between them where they differ by at least `b`, and one that
 * comes down to a bound at an end is not taken for one that passes it.
 *
 * @param from The value at the begin.
 * @param to The one at the end.
 * @param rates How fast it changes.
 * @param seconds Length of the time.
 */
export function rangeBetween(from: number, to: number, { terms, rest }: IRates, seconds: number): IRange {
  const bend: number = sizeTimes(terms[2]!, seconds * seconds) * (1 + SPARE);
  const apart: number = Math.abs(to - from);
  let [least, greatest]: [number, number] = [Math.min(from, to), Math.max(from, to)];
  if (bend > apart) {
    const middle: number = from / 2 + to / 2;
    const beside: number = bend / 4 + (apart / bend) * (apart / 4) +
      SPARE * (Math.abs(from) + Math.abs(to) + bend);
    [least, greatest] = [middle - beside, middle + beside];
  }
  const loose: number = 2 * rest * (1 + SPARE);
  return { least: least - loose, greatest: greatest + loose };
}
