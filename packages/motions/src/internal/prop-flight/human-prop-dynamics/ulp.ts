/**
 * One rounding step of a second.
 */
export function ulp(x: number): number {
  return Math.max(Number.MIN_VALUE, Math.abs(x) * Number.EPSILON);
}
