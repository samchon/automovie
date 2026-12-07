/**
 * Integral on [0, u] of the cubic speed ramp with zero endpoint slopes.
 */
export function rampIntegral(u: number): number {
  return u * u * u * (1 - u / 2);
}
