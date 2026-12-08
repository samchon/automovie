/**
 * Find a reachable witness on the flexion arc, or its closest approach if it
 * misses.
 */
export function nearest(
  distance: (ratio: number) => number,
  width: number,
  limit: number,
): number {
  const golden: number = (Math.sqrt(5) - 1) / 2;
  let low: number = 0;
  let high: number = 1;
  let left: number = high - golden * (high - low);
  let right: number = low + golden * (high - low);
  let a: number = distance(left);
  let b: number = distance(right);
  while (high - low > width && Math.min(a, b) > limit) {
    if (a <= b) {
      high = right;
      right = left;
      b = a;
      left = high - golden * (high - low);
      a = distance(left);
    } else {
      low = left;
      left = right;
      a = b;
      right = low + golden * (high - low);
      b = distance(right);
    }
  }
  return a <= b ? left : right;
}
