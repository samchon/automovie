/**
 * Two finite numbers in the IEEE 754 total order: by value, and negative zero
 * before positive zero (IEEE 754-2019 §5.10, `totalOrder`).
 * Parameter a: The first number.
 * Parameter b: The second number.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are the same
 *   value with the same sign.
 */
export function compareTotalNumber(a: number, b: number): number {
  if (a < b) return -1;
  if (a > b) return 1;
  if (a !== 0 || Object.is(a, b)) return 0;
  return Object.is(a, -0) ? -1 : 1;
}
