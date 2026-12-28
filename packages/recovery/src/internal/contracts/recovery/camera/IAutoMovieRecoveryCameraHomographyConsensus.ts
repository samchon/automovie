/**
 * Evidence from a planar fit on the selected epipolar inliers. A plane that
 * explains enough of them leaves two camera motions, and a rotation that does
 * leaves no baseline.
 */
export interface IAutoMovieRecoveryCameraHomographyConsensus {
  /** Number of fixed epipolar inliers offered to the planar competitor. */
  population: number;

  /**
   * Number of those pairs within the symmetric transfer bound for the best
   * homography.
   */
  support: number;

  /** Smallest integer count at which one map counts as explaining the pairs. */
  forbiddenSupport: number;

  /** Four-point proposals evaluated, including numerical refusals. */
  trials: number;

  /**
   * Ideal sampling target for finding the forbidden support, or null when a
   * finite target is unavailable.
   */
  requiredTrialsAtForbiddenSupport: number | null;

  /**
   * Whether the proposal count met the configured minimum and the conditional
   * target at the forbidden support.
   */
  conditionalTrialTargetMet: boolean;

  /** Whether an evaluated homography reaches or exceeds the forbidden support. */
  forbiddenOverlapFound: boolean;

  /**
   * Row-major rotation from the first camera into the second that alone
   * explains that many pairs, or null. The camera then only turned, or moved too
   * little for the transfer limit to show it.
   */
  rotation: number[] | null;

  /** Raw four-point proposals refused by numerical fitting or scoring. */
  numericalRefusals: number;

  /** Recognized numerical failures while refitting an improving support set. */
  refitRefusals: number;
}
