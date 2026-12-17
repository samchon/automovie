/** Linearized robust objective at one trial calibration. */
export interface IRecoveryPhotoBoardDesign {
  /** Weighted pixel Jacobian per residual coordinate. */
  readonly rows: readonly (readonly number[])[];

  /** Negative weighted residuals. */
  readonly right: readonly number[];
}
