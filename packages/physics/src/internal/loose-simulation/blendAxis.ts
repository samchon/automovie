/**
 * Read one axis of what some points have in common, each by its share.
 *
 * @param values Three numbers for each point.
 * @param from What the sum begins with.
 */
export function blendAxis(
  values: Float64Array,
  points: readonly number[],
  shares: readonly number[],
  axis: number,
  from: number = 0,
): number {
  let sum: number = from;
  for (let k: number = 0; k < points.length; ++k)
    sum += shares[k] * values[3 * points[k] + axis];
  return sum;
}
