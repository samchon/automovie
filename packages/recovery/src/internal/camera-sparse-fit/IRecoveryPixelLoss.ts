/** Quadratic model of what one pixel error costs. */
export interface IRecoveryPixelLoss {
  /** The soft loss plus the weighted barrier. */
  readonly cost: number;

  /** The soft loss alone. */
  readonly objective: number;

  /** Symmetric root of the curvature. Multiply it with the derivatives of the pixel. */
  readonly root: readonly [readonly [number, number], readonly [number, number]];

  /** Right side of the two rows, so that they have the slope of the cost. */
  readonly right: readonly [number, number];
}
