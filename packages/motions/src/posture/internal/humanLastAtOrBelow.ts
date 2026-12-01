/*
 * The last index i at most `last` whose value is at or below x, by binary
 * search over ascending values.
 * Parameter values: The ascending values.
 * Parameter last: The greatest index returned.
 * Returns: The reader of the index from the value sought, 0 when every value is
 * above it.
 */
export function prepareHumanLastAtOrBelow(
  values: readonly number[],
  last: number,
): (x: number) => number {
  return (x: number): number => {
    let low: number = 0;
    let high: number = last;
    while (low < high) {
      const middle: number = (low + high + 1) >> 1;
      if (values[middle]! <= x) low = middle;
      else high = middle - 1;
    }
    return low;
  };
}
