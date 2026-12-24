/** Differential chart for two independently editable lengths in the same unit. */
export interface IRecoveryPhotoRatio {
  /**
   * Nominal numerator length.
   *
   * @exclusiveMinimum 0
   */
  readonly numerator: number;

  /**
   * Nominal reference length. It must remain positive throughout the trial.
   *
   * @exclusiveMinimum 0
   */
  readonly reference: number;

  /** Nonzero signed change in the dimensionless ratio. */
  readonly increment: number;

  /**
   * Maximum fractional reference change in either direction. This
   * interval must cover every admitted reference change in the trial.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  readonly referenceRadius: number;
}
