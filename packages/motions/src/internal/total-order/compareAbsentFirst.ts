/**
 * Two optional values, an absent one first, present ones by their own order.
 * Parameter a: The first value.
 * Parameter b: The second value.
 * Parameter compare: The order of present values.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where neither is.
 */
export function compareAbsentFirst<T>(
  a: T | undefined,
  b: T | undefined,
  compare: (x: T, y: T) => number,
): number {
  if (a === undefined) return b === undefined ? 0 : -1;
  if (b === undefined) return 1;
  return compare(a, b);
}
