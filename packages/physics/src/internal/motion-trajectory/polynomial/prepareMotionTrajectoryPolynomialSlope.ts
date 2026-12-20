/**
 * Differentiate that same increment with respect to `u`.
 */
export function prepareMotionTrajectoryPolynomialSlope(
  a: number,
  b: number,
  c: number,
  d: number,
  e?: number,
): (u: number) => number {
  const quartic = (u: number, u2: number, u3: number): number =>
    a +
    (1 - 2 * u) * b +
    (2 * u - 3 * u2) * c +
    (2 * u - 6 * u2 + 4 * u3) * d;
  if (e === undefined)
    return (u: number): number => {
    const u2: number = u * u;
    return quartic(u, u2, u2 * u);
  };
  return (u: number): number => {
    const u2: number = u * u;
    const u3: number = u2 * u;
    return quartic(u, u2, u3) + (3 * u2 - 8 * u3 + 5 * u3 * u) * e;
  };
}
