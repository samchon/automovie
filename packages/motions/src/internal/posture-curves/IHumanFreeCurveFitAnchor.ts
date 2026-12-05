import type {
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * Only primitive fit seeds and native quaternion observations survive a query.
 */
export interface IHumanFreeCurveFitAnchor {
  /**
   * Actual branch and degree swivel of the validated canonical predecessor.
   */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
  /**
   * Actual postclamp chain world rotations, in supported goal insertion order.
   */
  rotations: readonly IAutoMovieQuaternion[];
}
