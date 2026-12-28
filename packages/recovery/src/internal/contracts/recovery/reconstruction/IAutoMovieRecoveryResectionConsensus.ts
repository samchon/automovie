import type {
  IAutoMovieRecoveryResectionRefinement,
} from "../fitting/IAutoMovieRecoveryResectionRefinement";
import type {
  IAutoMovieRecoveryMapPose,
} from "../map/IAutoMovieRecoveryMapPose";
import type {
  IAutoMovieRecoveryResectionAlternative,
} from "./IAutoMovieRecoveryResectionAlternative";

/** Qualified robust resection or explicit support and convergence refusal. */
export interface IAutoMovieRecoveryResectionConsensus {
  /** Accepted world-to-camera pose, or null for any qualification failure. */
  pose: IAutoMovieRecoveryMapPose | null;

  /** Final ascending support indices in the original paired input arrays. */
  indices: number[];

  /** Three-point proposals actually started. */
  trials: number;

  /** Ideal finite-population trial target at final support, or null if infinite. */
  requiredTrials: number | null;

  /** Eligible proposal-local nonlinear fits actually entered. */
  localRefinements: number;

  /** Draws without a pose and refused fits, not a degeneracy classification. */
  numericalRefusals: number;

  /**
   * Final fixed-support refits actually entered, over the best pose and the
   * other minima. Each pose is refitted until its support stays or an earlier
   * support returns.
   *
   * @minimum 0
   * @multipleOf 1
   */
  finalRefits: number;

  /** Whether the last converged final refit preserved exact support membership. */
  stable: boolean;

  /**
   * Other poses that meet the policy too, best first. They exist where flat or
   * distant points leave two readings; more views or other points decide. Null
   * if the best pose did not qualify or their search was refused.
   */
  alternatives: IAutoMovieRecoveryResectionAlternative[] | null;

  /** All final qualification failures; empty only for an accepted pose. */
  refusalReasons: string[];

  /** Last completed final fit, including explicit nonconvergence, or null. */
  refinement: IAutoMovieRecoveryResectionRefinement.IResult | null;
}
