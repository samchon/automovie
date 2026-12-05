import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A limb's joint records.
 */
export interface IPreparedLimbJoints {
  /**
   * The shoulder's or hip's.
   */
  upper: IAutoMovieJointPose;

  /**
   * The elbow's or knee's.
   */
  lower: IAutoMovieJointPose;

  /**
   * The wrist's or ankle's.
   */
  end: IAutoMovieJointPose;
}
