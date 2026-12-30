import { SAME } from "./SAME";

/**
 * Whether the span starting at `start` owns a push at `second`.
 *
 * The first span may resume within SAME of an impulse. At every later
 * boundary the preceding span already took the earlier timestamps.
 */
export function ownsImpulse(begin: number, start: number, second: number): boolean {
  return (second >= start || start === begin) && Math.abs(second - start) <= SAME;
}
