/**
 * The integral of the smooth step `10 u^3 - 15 u^4 + 6 u^5` from 0 to `u`.
 * Parameter u: The share of the ramp.
 * Returns: The integral, in units of the ramp's length.
 */
export function walkPaceIntegral(u: number): number {
  return 2.5 * u ** 4 - 3 * u ** 5 + u ** 6;
}
