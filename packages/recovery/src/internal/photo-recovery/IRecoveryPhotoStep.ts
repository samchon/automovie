/** Fixed linearization and the family of damped local solutions. */
export interface IRecoveryPhotoStep {
  /**
   * Infinity norm of the normalized gradient in pixels.
   *
   * @minimum 0
   */
  readonly gradient: number;

  /** Solve the same undamped design for a positive damping value. */
  readonly solve: (damping: number) => number[];
}
