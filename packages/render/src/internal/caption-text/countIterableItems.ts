/**
 * Number of items an iterable yields, without materializing them.
 */
export function countIterableItems(items: Iterable<unknown>): number {
  let count: number = 0;
  for (const _ of items) count += 1;
  return count;
}
