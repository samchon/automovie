import { findGreatest } from "./findGreatest";

/** Greatest number of seconds between two readings that tell whether a value rises. */
const STEP: number = 1 / 8192;

/**
 * Find a second at which a value lies on the other side of 0, between two seconds at which it
 * lies on the same one.
 *
 * Such a value comes nearer to 0 at the first second and goes away from it at the last one.
 * Where it does both, the nearest place in between is searched.
 *
 * @returns The second, or `null` when it stays on its side.
 */
export function findTurn(
  value: (second: number) => number,
  from: number,
  to: number,
): number | null {
  const above: boolean = value(from) > 0;
  const nearer = (second: number): number => (above
    ? -value(second)
    : value(second));
  const step: number = Math.min(STEP, (to - from) / 4);
  if (!(nearer(from + step) > nearer(from) &&
    nearer(to - step) > nearer(to)))
    return null;
  const found: number = findGreatest(nearer, from, to, 0);
  return value(found) > 0 === above ? null : found;
}
