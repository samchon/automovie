/**
 * Multiply two sizes of which one may have no bound.
 *
 * What is 0 stays 0 beside anything, and no positive product comes down to 0. The rounding is left to the caller.
 */
export function sizeTimes(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : Math.max(a * b, Number.MIN_VALUE);
}
