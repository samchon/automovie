/** Evaluate the four cubic Bernstein weights in basis order. */
export function computeRecoveryCubicBasis(t: number): number[] {
  return [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3];
}
