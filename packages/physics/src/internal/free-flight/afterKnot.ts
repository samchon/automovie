/** Index of the first strictly later knot in a rising list. */
export function afterKnot(knots: readonly number[], second: number): number {
  if (knots.length === 0 || knots[0]! > second) return 0;
  if (knots[knots.length - 1]! <= second) return knots.length;
  let low = 1, high = knots.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (knots[mid]! <= second) low = mid + 1;
    else high = mid;
  }
  return low;
}
