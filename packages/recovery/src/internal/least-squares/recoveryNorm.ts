import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Euclidean length of a residual column, or Frobenius norm of a flattened matrix.
 * Use the largest magnitude as the unit before squaring and Kahan summation on
 * the scaled squares. This uses constant space even for a whole image.
 */
export function recoveryNorm(values: ArrayLike<number>): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return Math.abs(values[0]!);
  if (values.length <= 4)
    return AutoMovieGeometryMath.hypot(values[0]!, values[1]!, values[2], values[3]);
  let scale = 0;
  for (let i = 0; i < values.length; i++)
    scale = Math.max(scale, Math.abs(values[i]!));
  // An overflowed residual gives an unbounded norm without dividing infinity by itself.
  if (scale === 0 || scale === Infinity) return scale;
  let sum = 0;
  let lost = 0;
  for (let i = 0; i < values.length; i++) {
    const ratio = values[i]! / scale;
    const term = ratio * ratio - lost;
    const next = sum + term;
    lost = (next - sum) - term;
    sum = next;
  }
  return scale * Math.sqrt(sum);
}
