import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * The angle between two directions, in degrees from 0 to 180.
 *
 * @returns Null when a direction has no length, or when the product of the
 *   lengths leaves the binary64 range, so that no angle is resolved.
 */
export function measureRecoveryTurnDegrees(
  a: readonly number[],
  b: readonly number[],
): number | null {
  const lengths: number = AutoMovieGeometryMath.hypot(a[0]!, a[1]!, a[2]) *
    AutoMovieGeometryMath.hypot(b[0]!, b[1]!, b[2]);
  if (lengths === 0 || lengths === Infinity) return null;
  const cosine: number =
    a.reduce((sum: number, x: number, k: number): number => sum + x * b[k]!, 0) /
      lengths;
  return (
    (AutoMovieGeometryMath.acos(Math.max(-1, Math.min(1, cosine))) * 180) /
    Math.PI
  );
}
