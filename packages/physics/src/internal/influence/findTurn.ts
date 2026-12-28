import { findGreatest } from "./findGreatest";

/** A second with the value that was read there. */
type Reading = readonly [second: number, value: number];

/**
 * Seconds from each end at which it is asked whether a value comes nearer to 0, at most a quarter of
 * the time between both. Over that time a value that turns changes by far more than its rounding.
 */
const STEP: number = 1 / 8192;

/**
 * Find a second at which a value lies on the other side of 0, between two seconds at which it
 * lies on the same one.
 *
 * Such a value comes nearer to 0 at the first second and goes away from it at the last one.
 * Where it does both, the nearest place in between is located by golden-section /
 * parabolic extremum search (`findGreatest`, Brent, *Algorithms for Minimization
 * without Derivatives*, 1973, ch. 5).
 *
 * @returns The reading, or `null` when it stays on its side.
 */
export function findTurn(
  value: (second: number) => number,
  from: Reading,
  to: Reading,
): Reading | null {
  const above: boolean = from[1] > 0;
  const nearer = (second: number): number => (above
    ? -value(second)
    : value(second));
  const step: number = Math.min(STEP, (to[0] - from[0]) / 4);
  if (
    nearer(from[0] + step) <= (above ? -from[1] : from[1]) ||
    nearer(to[0] - step) <= (above ? -to[1] : to[1])
  )
    return null;
  // A value of exactly 0 is on the side that is not above it.
  const [second, found]: Reading = findGreatest(nearer, from[0], to[0], 0);
  if (above ? found < 0 : found <= 0) return null;
  return [second, above ? -found : found];
}
