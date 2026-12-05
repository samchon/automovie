import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * The fitted hip and knee angles at one ankle-cross pose.
 */
export interface ISeatedAnkleCrossLegPose {
  hip: IAutoMovieJointPose;
  knee: IAutoMovieJointPose;
}
