/** Evaluate the four cubic Bernstein weights in basis order. */
export function computeRecoveryCubicBasis(t: number): number[] {
  const om: number = 1 - t;
  const om2: number = om * om;
  const t2: number = t * t;
  return [om2 * om, 3 * t * om2, 3 * t2 * om, t2 * t];
}
