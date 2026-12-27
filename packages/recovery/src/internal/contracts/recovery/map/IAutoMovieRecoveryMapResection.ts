/**
 * Completed 3D-to-2D registration diagnostics for a target camera. Retain the
 * evidence for both successful and refused resection.
 */
export interface IAutoMovieRecoveryMapResection {
  /**
   * Distinct existing landmark and target-feature pairs offered to
   * registration.
   */
  candidates: number;

  /**
   * Final scored pairs whose target projection has positive depth and residual
   * within the pixel limit.
   */
  inliers: number;

  /** Three-point proposals evaluated, including draws that no pose explains. */
  trials: number;

  /**
   * Ideal all-inlier trial target at the final measured support, or null when a
   * finite target is unavailable.
   */
  requiredTrials: number | null;

  /** Number of proposals refined because they beat the best so far. */
  localRefinements: number;

  /** Draws without a pose and refused fits during proposal or refit work. */
  numericalRefusals: number;

  /** Number of fixed-support final refinement attempts. */
  finalRefits: number;

  /** Whether final reclassification preserved the exact inlier index set. */
  stable: boolean;

  /**
   * Number of other poses that meet the policy too, or null if they were not
   * sought. Above zero, the used pose is the best one but not the only one, as
   * for a flat set far away.
   *
   * @minimum 0
   * @multipleOf 1
   */
  alternatives: number | null;

  /**
   * Convergence of the returned final refinement report, or null if no report
   * is available.
   */
  converged: boolean | null;

  /** Reasons the completed resection withheld a qualified camera. */
  refusalReasons: string[];
}
