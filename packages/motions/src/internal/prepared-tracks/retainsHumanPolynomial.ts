/**
 * Test the displacement before adding a possibly much larger origin.
 * A cubic also checks its leading term in displacement units. With its
 * initial rate and endpoint fixed, that term uniquely determines the curve.
 *
 * Higham, Accuracy and Stability of Numerical Algorithms, §3.1. From the
 * rounded displacement the longest path has five divisions, one scaling and
 * nine Horner operations. Absolute quintic weights sum to 10 + 15 + 6.
 * Monotone Hermite weights are bounded by 5 + 4×4 + 2×4 since a nonnegative
 * quadratic derivative has mean (q(0) + 3q(2/3))/4, and likewise in reverse.
 */
export function retainsHumanPolynomial(
  origin: number,
  delta: number,
  displacement: number,
  cubicError: number = 0,
): boolean {
  const relative: number =
    31 * (15 * (Number.EPSILON / 2)) / (1 - 15 * (Number.EPSILON / 2));
  const bound: number = Math.abs(delta) * relative;
  return Number.isFinite(origin + displacement) &&
    Number.isFinite(delta) &&
    Math.abs(displacement - delta) <= bound &&
    Math.abs(cubicError) <= bound;
}
