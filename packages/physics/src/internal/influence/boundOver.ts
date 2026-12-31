import { SPARE } from "../free-flight/SPARE";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound a size at any second of a time from what it is at the begin.
 *
 * @param rate Greatest rate of what has that size. Infinity where nothing tells it.
 * @param length Seconds. At 0 the size at the begin is left as it is.
 * @param most What bounds the size over the whole time already.
 */
export function boundOver(read: number, rate: number, length: number, most: number = Infinity): number {
  return length === 0 ? read : Math.min(most, (read + sizeTimes(rate, length)) * (1 + SPARE));
}
