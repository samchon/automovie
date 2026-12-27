import type {
  IAutoMovieRecoveryMapPose,
} from "../map/IAutoMovieRecoveryMapPose";

/**
 * Optional caller-owned evidence from one attempted pose initialization. A fresh
 * record starts at admission. The poses never qualify a camera for use.
 */
export interface IAutoMovieRecoveryResectionDesignTrace {
  /** Operation about to run, or complete when poses were found. */
  stage: "admission" | "search" | "complete";

  /** Every pose found with the points in front, absent until complete. */
  poses?: IAutoMovieRecoveryMapPose[];
}
