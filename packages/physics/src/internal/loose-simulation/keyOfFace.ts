/**
 * Write one number for the corners of a side, whatever their order.
 *
 * @param count How many points there are. Three corners of 200,000 points are still told apart exactly.
 */
export function keyOfFace(corners: readonly number[], count: number): number {
  return [...corners]
    .sort((a, b) => a - b)
    .reduce((key, corner) => key * count + corner, 0);
}
