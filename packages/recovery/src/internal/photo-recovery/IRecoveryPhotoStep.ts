/** Fixed linearization and the family of damped local solutions. */
export interface IRecoveryPhotoStep {
  /**
   * Infinity norm of the normalized gradient in pixels.
   *
   * @minimum 0
   */
  readonly gradient: number;

  /**
   * Smallest singular value of the normalized design over the largest.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly designRatio: number;

  /** Standard deviation of every unknown for residuals of standard deviation one. */
  readonly unitDeviations: readonly number[];

  /** Solve the same undamped design for a positive damping value. */
  readonly solve: (damping: number) => number[];
}
