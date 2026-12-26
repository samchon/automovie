import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Measure the soft-L1 loss of one residual.
 *
 * The cost is c²(√(1 + (r/c)²) − 1), which is r²/2 for a small residual and
 * grows linearly for a large one. The weight multiplies the residual and its
 * derivatives, so that half their square has the gradient of the cost.
 *
 * @param norm Length of the residual.
 * @param scale Length `c` at which the loss turns linear, in the same unit.
 */
export function measureRecoverySoftLoss(
  norm: number,
  scale: number,
): { cost: number; weight: number } {
  const hypotenuse: number = AutoMovieGeometryMath.hypot(1, norm / scale);
  // Rationalizing √(1 + z²) − 1 preserves the loss of a small residual.
  return {
    cost: norm * (norm / (hypotenuse + 1)),
    weight: 1 / Math.sqrt(hypotenuse),
  };
}
