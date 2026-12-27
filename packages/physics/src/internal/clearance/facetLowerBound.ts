/**
 * Lower bound after three corners move from the recorded positions.
 *
 * Barycentric interpolation cannot move a point farther than the farthest
 * corner. Scale the norm to avoid overflow and underflow. Each subtraction,
 * division, product, sum and square root adds at most one relative epsilon
 * or one subnormal unit. The longest path through the scaled norm takes
 * fewer than sixteen such errors including the squared ratios.
 */
export function facetLowerBound(
  record: Float64Array,
  corners: Float64Array,
): number {
  let most: number = 0;
  for (let at: number = 0; at < 9; at += 3) {
    const x: number = Math.abs(corners[at]! - record[at + 1]!);
    const y: number = Math.abs(corners[at + 1]! - record[at + 2]!);
    const z: number = Math.abs(corners[at + 2]! - record[at + 3]!);
    const scale: number = Math.max(x, y, z);
    if (scale === 0) continue;
    const u: number = x / scale;
    const v: number = y / scale;
    const w: number = z / scale;
    most = Math.max(most, scale * Math.sqrt(u * u + v * v + w * w));
  }
  if (most === 0) return record[0]!;
  const movedHi: number = most * (1 +
    16 * Number.EPSILON) +
    16 * Number.MIN_VALUE;
  const room: number = record[0]! - movedHi;
  return room - Math.abs(room) * Number.EPSILON - Number.MIN_VALUE;
}
