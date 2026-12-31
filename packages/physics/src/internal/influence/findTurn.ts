import { findGreatest } from "./findGreatest";

/** A second with the value that was read there. */
type Reading = readonly [second: number, value: number];

/**
 * Upper bound in seconds for the endpoint slope probe; scaled down to `span * 1e-6`
 * (floored above binary64 rounding) so narrow one-turn peaks near either endpoint are
 * not stepped over.
 */
const STEP: number = 1 / 8192;

/**
 * Find a second at which a value lies on the other side of 0, between two seconds at which it
 * lies on the same one.
 *
 * Such a value comes nearer to 0 at the first second and goes away from it at the last one.
 * Where it does both, the nearest place in between is located by golden-section extremum
 * search (`findGreatest`).
 *
 * @returns The reading, or `null` when it stays on its side.
 */
export function findTurn(
  value: (second: number) => number,
  from: Reading,
  to: Reading,
): Reading | null {
  const span: number = to[0] - from[0];
  const scale: number = Math.max(1, Math.abs(from[0]), Math.abs(to[0]));
  const step: number = Math.min(
    span / 4,
    Math.max(16 * Number.EPSILON * scale, Math.min(STEP, span * 1e-6)),
  );
  const left: number = from[0] + step;
  const right: number = to[0] - step;
  if (left <= from[0] || right >= to[0]) return null;
  const above: boolean = from[1] > 0;
  const nearer = (second: number): number => (above
    ? -value(second)
    : value(second));
  const leftVal: number = nearer(left);
  // A value of exactly 0 is on the side that is not above it.
  if (above ? leftVal >= 0 : leftVal > 0)
    return [left, above ? -leftVal : leftVal];
  const rightVal: number = nearer(right);
  if (above ? rightVal >= 0 : rightVal > 0)
    return [right, above ? -rightVal : rightVal];
  if (
    leftVal <= (above ? -from[1] : from[1]) ||
    rightVal <= (above ? -to[1] : to[1])
  )
    return null;
  const [second, found]: Reading = findGreatest(nearer, from[0], to[0], 0);
  if (above ? found < 0 : found <= 0) return null;
  return [second, above ? -found : found];
}
