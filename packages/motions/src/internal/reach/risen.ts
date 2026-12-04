/**
 * The share of a minimum-jerk speed rise's distance covered by a share of its
 * time: the integral of `10 u^3 - 15 u^4 + 6 u^5`, which is 1/2 at the end.
 */
export function risen(u: number): number {
  const v: number = Math.max(0, Math.min(1, u));
  return v ** 4 * (2.5 - 3 * v + v * v);
}
