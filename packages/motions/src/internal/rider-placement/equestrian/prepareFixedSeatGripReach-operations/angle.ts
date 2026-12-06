/**
 * Clamp normalized dot products at the endpoints of the inverse cosine.
 */
export function angle(dot: number): number {
  return Math.acos(Math.max(-1, Math.min(1, dot)));
}
