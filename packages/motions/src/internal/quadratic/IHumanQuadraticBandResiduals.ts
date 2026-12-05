/**
 * Infinity-norm residuals and their normalization scales, in both original
 * and equilibrated units. The solver rejects overflowed iteration values.
 */
export interface IHumanQuadraticBandResiduals {
  /**
   * The unscaled primal residual `‖Ax - z‖∞`.
   */
  primal: number;

  /**
   * Its scale, `max(‖Ax‖∞, ‖z‖∞)`.
   */
  primalScale: number;

  /**
   * The unscaled dual residual `‖Px + q + Aᵀy‖∞`.
   */
  dual: number;

  /**
   * Its scale, `max(‖Px‖∞, ‖Aᵀy‖∞, ‖q‖∞)`.
   */
  dualScale: number;

  /**
   * The scaled primal residual.
   */
  scaledPrimal: number;

  /**
   * Its scale.
   */
  scaledPrimalScale: number;

  /**
   * The scaled dual residual.
   */
  scaledDual: number;

  /**
   * Its scale.
   */
  scaledDualScale: number;
}
