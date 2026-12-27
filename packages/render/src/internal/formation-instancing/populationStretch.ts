/**
 * The largest stretch squared is the largest eigenvalue of either Gram
 * matrix. Bound it by the smaller maximum absolute row sum. This stays
 * tight for an axis scale before or after a rotation, including a rotated
 * formation beneath a nonuniformly scaled parent.
 */
export function populationStretch(e: readonly number[]): number {
  if (e[1] === 0 && e[2] === 0 && e[4] === 0 && e[6] === 0 && e[8] === 0 && e[9] === 0)
    return Math.max(Math.abs(e[0]!), Math.abs(e[5]!), Math.abs(e[10]!));
  const size: number = Math.max(
    Math.abs(e[0]!), Math.abs(e[1]!), Math.abs(e[2]!),
    Math.abs(e[4]!), Math.abs(e[5]!), Math.abs(e[6]!),
    Math.abs(e[8]!), Math.abs(e[9]!), Math.abs(e[10]!),
  );
  if (size === 0) return 0;
  function bound(step: number, stride: number): number {
    function dot(i: number, j: number): number {
      return Math.abs(
        (e[i]! / size) * (e[j]! / size) +
        (e[i + step]! / size) * (e[j + step]! / size) +
        (e[i + 2 * step]! / size) * (e[j + 2 * step]! / size),
      );
    }
    const xy: number = dot(0, stride);
    const xz: number = dot(0, 2 * stride);
    const yz: number = dot(stride, 2 * stride);
    return Math.max(
      dot(0, 0) + xy + xz,
      dot(stride, stride) + xy + yz,
      dot(2 * stride, 2 * stride) + xz + yz,
    );
  }
  return size * Math.sqrt(Math.min(bound(1, 4), bound(4, 1)));
}
