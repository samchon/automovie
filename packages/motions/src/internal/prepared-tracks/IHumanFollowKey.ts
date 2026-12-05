import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A following chain's joints at one second.
 */
export interface IHumanFollowKey {
  /** The motion's second. */
  time: number;

  /** Each bone's record, in chain order. */
  joints: readonly IAutoMovieJointPose[];
}
