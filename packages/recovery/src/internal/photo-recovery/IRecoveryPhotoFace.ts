/** Least-squares solution on one active face of the physical box. */
export interface IRecoveryPhotoFace {
  /** Original-coordinate directions omitted by truncation, for feasible probes only. */
  readonly omitted: readonly (readonly number[])[];

  /** Candidate in original coordinates, before enforcing the free bounds. */
  readonly candidate: readonly number[];

  /** Projected residual in the original row units. */
  readonly residual: readonly number[];

  /**
   * Retained left directions on this face.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  readonly rank: number;

  /** Column-normalized free-design spectrum. */
  readonly singularValues: readonly number[];

  /**
   * Cutoff relative to the largest normalized singular value.
   *
   * @minimum 0
   */
  readonly relativeCutoff: number;

  /**
   * Actual relative Frobenius error of the decomposition.
   *
   * @minimum 0
   */
  readonly reconstructionError: number;
}
