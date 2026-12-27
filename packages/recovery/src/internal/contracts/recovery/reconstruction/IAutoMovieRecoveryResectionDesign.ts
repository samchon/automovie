import type {
  IAutoMovieRecoveryMapPose,
} from "../map/IAutoMovieRecoveryMapPose";

/** The calibrated camera pose that brings world points closest to their rays. */
export interface IAutoMovieRecoveryResectionDesign extends IAutoMovieRecoveryResectionDesign.IMinimum {
  /**
   * The other local minima with every point in front, best first. Flat or
   * distant sets and sets of three points can have some.
   */
  alternatives: IAutoMovieRecoveryResectionDesign.IMinimum[];

  /**
   * Starts of the search that ended without a minimum: out of budget, by an
   * overflow or at a singular step. Above 0 another minimum may be missing.
   *
   * @type uint32
   */
  unfinishedSearches: number;
}
export namespace IAutoMovieRecoveryResectionDesign {
  /** One local minimum of the distances between points and rays. */
  export interface IMinimum {
    /** Proper row-major world-to-camera pose in the existing map gauge. */
    pose: IAutoMovieRecoveryMapPose;

    /** Smallest over largest singular value of the three turns at the minimum. */
    designRatio: number;

    /** Root mean square distance of the points from their rays, in world units. */
    rayError: number;
  }
}
