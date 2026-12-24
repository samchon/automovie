/** Local linear evidence for one target change. */
export interface IRecoveryPhotoSensitivity {
  /**
   * Count of two-sided measurement rows.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  readonly measurements: number;

  /**
   * Resolved dimension of the column-normalized nuisance span.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  readonly nuisanceRank: number;

  /** Singular values of the normalized design, including null directions. */
  readonly singularValues: readonly number[];

  /**
   * Cutoff relative to the leading singular value.
   *
   * @minimum 0
   */
  readonly relativeCutoff: number;

  /**
   * Relative Frobenius reconstruction error of the normalized design.
   *
   * @minimum 0
   */
  readonly reconstructionError: number;

  /**
   * Estimated residual norm after unconstrained nuisance compensation.
   *
   * @minimum 0
   */
  readonly unconstrainedResidual: number;

  /** A feasible change in each original nuisance coordinate. */
  readonly compensation: readonly number[];

  /**
   * Euclidean norm at that change, estimated in binary64.
   *
   * @minimum 0
   */
  readonly feasibleResidual: number;

  /**
   * Outward-rounded upper bound on the minimum from this feasible point.
   *
   * @minimum 0
   */
  readonly upperBound: number;

  /**
   * Number of least-squares faces visited, including the initial fit.
   *
   * @type int64
   * @minimum 1
   * @maximum 9007199254740991
   */
  readonly faceSolves: number;

  /** Why a measured increment can or cannot pass the linear screen. */
  readonly decision:
    | "no-measurements"
    | "unknown-precision"
    | "separated"
    | "within-threshold"
    | "unbounded-direction"
    | "work-limit"
    | "truncated-direction"
    | "inconclusive";

  /**
   * Certified floor over the supplied box. A zero floor alone cannot prove absorption.
   *
   * @minimum 0
   */
  readonly lowerBound: number;
}
