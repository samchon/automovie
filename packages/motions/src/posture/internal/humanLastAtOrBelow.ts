/*
 * The last index i at most `last` whose value is at or below x, by binary
 * search over ascending values.
 * Parameter values: The ascending values.
 * Parameter x: The value sought.
 * Parameter last: The greatest index returned.
 * Returns: The index, 0 when every value is above x.
 */
export function humanLastAtOrBelow(
  values: readonly number[],
  x: number,
  last: number,
): number {
  let low: number = 0;
  let high: number = last;
  while (low < high) {
    const middle: number = (low + high + 1) >> 1;
    if (values[middle]! <= x) low = middle;
    else high = middle - 1;
  }
  return low;
}
